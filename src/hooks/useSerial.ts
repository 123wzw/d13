import { useState, useCallback, useRef } from 'react';
import type { SerialConfig, SerialLog } from '../types';
import { bytesToHex } from '../serial/protocol';

export function useSerial() {
  const [isConnected, setIsConnected] = useState(false);
  const [port, setPort] = useState<SerialPort | null>(null);
  const [logs, setLogs] = useState<SerialLog[]>([]);
  const [config, setConfig] = useState<SerialConfig>({
    baudRate: 9600,
    dataBits: 8,
    stopBits: 1,
    parity: 'none',
  });

  const readerRef = useRef<ReadableStreamDefaultReader | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter | null>(null);
  const readingRef = useRef(false);

  const addLog = useCallback((log: Omit<SerialLog, 'timestamp'>) => {
    setLogs(prev => [
      ...prev.slice(-100),
      { ...log, timestamp: new Date().toISOString() },
    ]);
  }, []);

  const connect = useCallback(async (newConfig?: SerialConfig) => {
    if (!navigator.serial) {
      addLog({
        type: 'error',
        message: 'Web Serial API not supported. Please use Chrome browser.',
      });
      return false;
    }

    try {
      const selectedPort = await navigator.serial.requestPort();
      const serialConfig = newConfig || config;

      await selectedPort.open({
        baudRate: serialConfig.baudRate,
        dataBits: serialConfig.dataBits,
        stopBits: serialConfig.stopBits,
        parity: serialConfig.parity as ParityType,
      });

      setPort(selectedPort);
      setIsConnected(true);
      setConfig(serialConfig);

      addLog({
        type: 'info',
        message: `Connected to serial port at ${serialConfig.baudRate} baud`,
      });

      return true;
    } catch (error) {
      addLog({
        type: 'error',
        message: `Connection failed: ${(error as Error).message}`,
      });
      return false;
    }
  }, [config, addLog]);

  const disconnect = useCallback(async () => {
    readingRef.current = false;

    if (readerRef.current) {
      try {
        await readerRef.current.cancel();
      } catch {
        // ignore
      }
      readerRef.current = null;
    }

    if (writerRef.current) {
      try {
        writerRef.current.releaseLock();
      } catch {
        // ignore
      }
      writerRef.current = null;
    }

    if (port) {
      try {
        await port.close();
      } catch {
        // ignore
      }
      setPort(null);
    }

    setIsConnected(false);
    addLog({ type: 'info', message: 'Disconnected from serial port' });
  }, [port, addLog]);

  const sendData = useCallback(async (data: number[]) => {
    if (!port || !isConnected) {
      addLog({ type: 'error', message: 'Not connected to serial port' });
      return false;
    }

    try {
      const writer = port.writable?.getWriter();
      if (!writer) {
        addLog({ type: 'error', message: 'No writable stream available' });
        return false;
      }

      await writer.write(new Uint8Array(data));
      writer.releaseLock();

      addLog({
        type: 'tx',
        message: 'Sent data',
        hexData: bytesToHex(data),
      });

      return true;
    } catch (error) {
      addLog({
        type: 'error',
        message: `Send failed: ${(error as Error).message}`,
      });
      return false;
    }
  }, [port, isConnected, addLog]);

  const readData = useCallback(async (timeout: number = 500): Promise<number[] | null> => {
    if (!port || !isConnected) {
      return null;
    }

    try {
      const reader = port.readable?.getReader();
      if (!reader) {
        return null;
      }

      const buffer: number[] = [];
      const startTime = Date.now();

      while (Date.now() - startTime < timeout) {
        const { value, done } = await Promise.race([
          reader.read(),
          new Promise<{ value: undefined; done: boolean }>((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), timeout)
          ),
        ]).catch(() => ({ value: undefined, done: true }));

        if (done) break;
        if (value) {
          buffer.push(...Array.from(value));
        }

        if (buffer.length > 0) {
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }

      reader.releaseLock();

      if (buffer.length > 0) {
        addLog({
          type: 'rx',
          message: 'Received data',
          hexData: bytesToHex(buffer),
        });
      }

      return buffer.length > 0 ? buffer : null;
    } catch (error) {
      addLog({
        type: 'error',
        message: `Read failed: ${(error as Error).message}`,
      });
      return null;
    }
  }, [port, isConnected, addLog]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return {
    isConnected,
    port,
    config,
    logs,
    connect,
    disconnect,
    sendData,
    readData,
    setConfig,
    clearLogs,
  };
}
