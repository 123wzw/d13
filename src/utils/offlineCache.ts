import type { DeviceData } from '../types';

const DB_NAME = 'ModbusGatewayCache';
const DB_VERSION = 1;
const STORE_NAME = 'pendingRequests';
const MAX_CACHE_SIZE = 50000;
const BATCH_SEND_SIZE = 100;

export interface CachedRequest {
  id?: number;
  data: DeviceData;
  timestamp: string;
  retryCount: number;
  lastError?: string;
}

class OfflineCache {
  private db: IDBDatabase | null = null;
  private isInitialized = false;
  private isSending = false;
  private onStatusChange?: (pendingCount: number, isOnline: boolean) => void;

  async init(): Promise<void> {
    if (this.isInitialized) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        this.isInitialized = true;
        this.setupDatabaseHooks();
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('retryCount', 'retryCount', { unique: false });
        }
      };
    });
  }

  private setupDatabaseHooks(): void {
    window.addEventListener('online', () => {
      console.log('Network online - starting batch send');
      this.notifyStatusChange();
      this.batchSendPendingRequests();
    });

    window.addEventListener('offline', () => {
      console.log('Network offline');
      this.notifyStatusChange();
    });
  }

  private notifyStatusChange(): void {
    if (this.onStatusChange) {
      this.getPendingCount().then(count => {
        this.onStatusChange?.(count, navigator.onLine);
      });
    }
  }

  setStatusCallback(callback: (pendingCount: number, isOnline: boolean) => void): void {
    this.onStatusChange = callback;
    this.notifyStatusChange();
  }

  async addRequest(data: DeviceData): Promise<number> {
    await this.ensureInitialized();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const request: CachedRequest = {
        data,
        timestamp: new Date().toISOString(),
        retryCount: 0,
      };

      const addRequest = store.add(request);

      addRequest.onsuccess = () => {
        this.notifyStatusChange();
        const id = addRequest.result as number;
        this.trimCacheIfNeeded();
        resolve(id);
      };

      addRequest.onerror = () => {
        reject(addRequest.error);
      };
    });
  }

  async addRequestsBatch(datas: DeviceData[]): Promise<number[]> {
    await this.ensureInitialized();

    const ids: number[] = [];
    
    for (const data of datas) {
      const id = await this.addRequest(data);
      ids.push(id);
    }

    return ids;
  }

  private async trimCacheIfNeeded(): Promise<void> {
    const count = await this.getPendingCount();
    
    if (count > MAX_CACHE_SIZE) {
      const toDelete = count - MAX_CACHE_SIZE + Math.floor(MAX_CACHE_SIZE * 0.1);
      await this.deleteOldestRequests(toDelete);
    }
  }

  private async deleteOldestRequests(count: number): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('timestamp');
      const cursorRequest = index.openCursor(null, 'next');
      let deleted = 0;

      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        
        if (cursor && deleted < count) {
          cursor.delete();
          deleted++;
          cursor.continue();
        } else {
          this.notifyStatusChange();
          resolve();
        }
      };
    });
  }

  async getPendingCount(): Promise<number> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const countRequest = store.count();

      countRequest.onsuccess = () => {
        resolve(countRequest.result as number);
      };

      countRequest.onerror = () => {
        resolve(0);
      };
    });
  }

  async getPendingRequests(limit: number = BATCH_SEND_SIZE): Promise<CachedRequest[]> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('timestamp');
      const cursorRequest = index.openCursor(null, 'next');
      const requests: CachedRequest[] = [];

      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        
        if (cursor && requests.length < limit) {
          requests.push(cursor.value as CachedRequest);
          cursor.continue();
        } else {
          resolve(requests);
        }
      };

      cursorRequest.onerror = () => {
        resolve([]);
      };
    });
  }

  async deleteRequest(id: number): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const deleteRequest = store.delete(id);

      deleteRequest.onsuccess = () => {
        this.notifyStatusChange();
        resolve();
      };

      deleteRequest.onerror = () => {
        resolve();
      };
    });
  }

  async updateRetryCount(id: number, error?: string): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const request = getRequest.result as CachedRequest;
        if (request) {
          request.retryCount++;
          if (error) {
            request.lastError = error;
          }
          store.put(request);
        }
        resolve();
      };

      getRequest.onerror = () => {
        resolve();
      };
    });
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }
  }

  async batchSendPendingRequests(): Promise<{ sent: number; failed: number }> {
    if (this.isSending || !navigator.onLine) {
      return { sent: 0, failed: 0 };
    }

    this.isSending = true;
    let totalSent = 0;
    let totalFailed = 0;

    try {
      let hasMore = true;

      while (hasMore && navigator.onLine) {
        const pendingRequests = await this.getPendingRequests(BATCH_SEND_SIZE);
        
        if (pendingRequests.length === 0) {
          hasMore = false;
          break;
        }

        const batchData = pendingRequests.map(req => req.data);
        
        try {
          const response = await fetch('http://localhost:3001/api/data/batch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ data: batchData }),
          });

          if (response.ok) {
            for (const req of pendingRequests) {
              if (req.id !== undefined) {
                await this.deleteRequest(req.id);
              }
            }
            totalSent += pendingRequests.length;
          } else {
            for (const req of pendingRequests) {
              if (req.id !== undefined) {
                await this.updateRetryCount(req.id, `HTTP ${response.status}`);
              }
            }
            totalFailed += pendingRequests.length;
            hasMore = false;
          }
        } catch (error) {
          for (const req of pendingRequests) {
            if (req.id !== undefined) {
              await this.updateRetryCount(req.id, (error as Error).message);
            }
          }
          totalFailed += pendingRequests.length;
          hasMore = false;
        }

        if (hasMore) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }
    } finally {
      this.isSending = false;
      this.notifyStatusChange();
    }

    return { sent: totalSent, failed: totalFailed };
  }

  async clearAll(): Promise<void> {
    await this.ensureInitialized();

    return new Promise((resolve) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const clearRequest = store.clear();

      clearRequest.onsuccess = () => {
        this.notifyStatusChange();
        resolve();
      };

      clearRequest.onerror = () => {
        resolve();
      };
    });
  }

  isOnline(): boolean {
    return navigator.onLine;
  }
}

export const offlineCache = new OfflineCache();
