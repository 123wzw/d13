import React, { useState, useEffect } from 'react';
import { offlineCache } from '../utils/offlineCache';

interface OfflineStatusProps {
  onManualSync?: () => Promise<void>;
}

export function OfflineStatus({ onManualSync }: OfflineStatusProps) {
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    offlineCache.init().catch(console.error);

    offlineCache.setStatusCallback((count, online) => {
      setPendingCount(count);
      setIsOnline(online);
    });

    return () => {
      offlineCache.setStatusCallback(() => {});
    };
  }, []);

  const handleSync = async () => {
    if (isSyncing || pendingCount === 0 || !isOnline) return;

    setIsSyncing(true);
    try {
      if (onManualSync) {
        await onManualSync();
      } else {
        await offlineCache.batchSendPendingRequests();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearCache = async () => {
    if (window.confirm(`确定要清除 ${pendingCount} 条待发送数据吗？`)) {
      await offlineCache.clearAll();
    }
  };

  const getStatusColor = () => {
    if (!isOnline) return 'bg-error';
    if (pendingCount > 0) return 'bg-warning';
    return 'bg-green-500';
  };

  const getStatusText = () => {
    if (!isOnline) return '离线模式';
    if (pendingCount > 0) return `${pendingCount} 条待发送`;
    return '在线同步';
  };

  return (
    <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-600">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-accent">离线缓存状态</h3>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${getStatusColor()} ${isSyncing ? 'animate-pulse' : ''}`} />
          <span className="text-xs text-industrial-300">{getStatusText()}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-industrial-700 rounded p-3">
          <div className="text-xs text-industrial-400 mb-1">待发送数据</div>
          <div className="text-2xl font-bold text-white">{pendingCount}</div>
        </div>
        <div className="bg-industrial-700 rounded p-3">
          <div className="text-xs text-industrial-400 mb-1">网络状态</div>
          <div className={`text-xl font-bold ${isOnline ? 'text-green-500' : 'text-error'}`}>
            {isOnline ? '在线' : '离线'}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSync}
          disabled={!isOnline || pendingCount === 0 || isSyncing}
          className="flex-1 py-2 px-3 rounded text-sm font-medium bg-accent hover:bg-green-400 text-industrial-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSyncing ? '同步中...' : '立即同步'}
        </button>
        <button
          onClick={handleClearCache}
          disabled={pendingCount === 0}
          className="py-2 px-3 rounded text-sm font-medium bg-industrial-600 hover:bg-industrial-500 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          清除缓存
        </button>
      </div>

      {!isOnline && (
        <div className="mt-3 p-2 bg-error/20 rounded border border-error/30">
          <p className="text-xs text-error">
            ⚠️ 当前网络不可用，数据已自动保存到本地缓存，网络恢复后将自动重传。
          </p>
        </div>
      )}

      {isOnline && pendingCount > 0 && (
        <div className="mt-3 p-2 bg-warning/20 rounded border border-warning/30">
          <p className="text-xs text-warning">
            ℹ️ 检测到 {pendingCount} 条待发送数据，将在后台自动同步。
          </p>
        </div>
      )}
    </div>
  );
}
