import React, { useRef, useEffect } from 'react';
import type { SerialLog } from '../types';

interface SerialConsoleProps {
  logs: SerialLog[];
  onClear: () => void;
}

export function SerialConsole({ logs, onClear }: SerialConsoleProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogColor = (type: SerialLog['type']) => {
    switch (type) {
      case 'tx':
        return 'text-blue-400';
      case 'rx':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getLogPrefix = (type: SerialLog['type']) => {
    switch (type) {
      case 'tx':
        return 'TX →';
      case 'rx':
        return 'RX ←';
      case 'error':
        return 'ERR!';
      default:
        return 'INFO';
    }
  };

  return (
    <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-600">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-accent">通信日志</h3>
        <button
          onClick={onClear}
          className="text-sm px-3 py-1 bg-industrial-600 hover:bg-industrial-500 rounded text-white transition-colors"
        >
          清空
        </button>
      </div>

      <div
        ref={scrollRef}
        className="bg-industrial-900 rounded p-3 h-64 overflow-y-auto font-mono text-xs"
      >
        {logs.length === 0 ? (
          <div className="text-industrial-500">暂无日志...</div>
        ) : (
          logs.map((log, index) => (
            <div key={index} className={`${getLogColor(log.type)} mb-1`}>
              <span className="text-industrial-500 mr-2">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className="mr-2 font-bold">{getLogPrefix(log.type)}</span>
              <span>{log.message}</span>
              {log.hexData && (
                <div className="ml-16 text-industrial-400">{log.hexData}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
