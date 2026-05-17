import React from 'react';
import type { SerialConfig as SerialConfigType } from '../types';

interface SerialConfigProps {
  config: SerialConfigType;
  isConnected: boolean;
  onConfigChange: (config: SerialConfigType) => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

const baudRates = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];
const dataBitsOptions = [7, 8];
const stopBitsOptions = [1, 2];
const parityOptions = [
  { value: 'none', label: 'None' },
  { value: 'even', label: 'Even' },
  { value: 'odd', label: 'Odd' },
];

export function SerialConfig({
  config,
  isConnected,
  onConfigChange,
  onConnect,
  onDisconnect,
}: SerialConfigProps) {
  return (
    <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-600">
      <h3 className="text-lg font-semibold mb-4 text-accent">串口配置</h3>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm text-industrial-300 mb-1">波特率</label>
          <select
            value={config.baudRate}
            onChange={(e) => onConfigChange({ ...config, baudRate: Number(e.target.value) })}
            disabled={isConnected}
            className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
          >
            {baudRates.map((rate) => (
              <option key={rate} value={rate}>{rate}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-industrial-300 mb-1">数据位</label>
          <select
            value={config.dataBits}
            onChange={(e) => onConfigChange({ ...config, dataBits: Number(e.target.value) })}
            disabled={isConnected}
            className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
          >
            {dataBitsOptions.map((bits) => (
              <option key={bits} value={bits}>{bits}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-industrial-300 mb-1">停止位</label>
          <select
            value={config.stopBits}
            onChange={(e) => onConfigChange({ ...config, stopBits: Number(e.target.value) })}
            disabled={isConnected}
            className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
          >
            {stopBitsOptions.map((bits) => (
              <option key={bits} value={bits}>{bits}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-industrial-300 mb-1">校验位</label>
          <select
            value={config.parity}
            onChange={(e) => onConfigChange({ ...config, parity: e.target.value as 'none' | 'even' | 'odd' })}
            disabled={isConnected}
            className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
          >
            {parityOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-accent animate-pulse-glow' : 'bg-error'}`} />
        <span className="text-sm text-industrial-300">
          {isConnected ? '已连接' : '未连接'}
        </span>
      </div>

      <button
        onClick={isConnected ? onDisconnect : onConnect}
        className={`mt-4 w-full py-2 px-4 rounded font-semibold transition-all ${
          isConnected
            ? 'bg-error hover:bg-red-600 text-white'
            : 'bg-accent hover:bg-green-400 text-industrial-900'
        }`}
      >
        {isConnected ? '断开连接' : '连接串口'}
      </button>
    </div>
  );
}
