import React, { useState } from 'react';
import type { ModbusResponse } from '../types';

interface ModbusPanelProps {
  isConnected: boolean;
  onSendCommand: (slaveAddress: number, startAddress: number, quantity: number) => Promise<ModbusResponse | null>;
}

export function ModbusPanel({ isConnected, onSendCommand }: ModbusPanelProps) {
  const [slaveAddress, setSlaveAddress] = useState(1);
  const [startAddress, setStartAddress] = useState(0);
  const [quantity, setQuantity] = useState(4);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    setSending(true);
    await onSendCommand(slaveAddress, startAddress, quantity);
    setSending(false);
  };

  return (
    <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-600">
      <h3 className="text-lg font-semibold mb-4 text-accent">Modbus 命令</h3>

      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-industrial-300 mb-1">从站地址</label>
            <input
              type="number"
              min="1"
              max="247"
              value={slaveAddress}
              onChange={(e) => setSlaveAddress(Number(e.target.value))}
              disabled={!isConnected || sending}
              className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm text-industrial-300 mb-1">起始地址</label>
            <input
              type="number"
              min="0"
              value={startAddress}
              onChange={(e) => setStartAddress(Number(e.target.value))}
              disabled={!isConnected || sending}
              className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm text-industrial-300 mb-1">寄存器数量</label>
            <input
              type="number"
              min="1"
              max="125"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              disabled={!isConnected || sending}
              className="w-full bg-industrial-700 border border-industrial-500 rounded px-3 py-2 text-white focus:outline-none focus:border-accent disabled:opacity-50"
            />
          </div>
        </div>

        <div className="bg-industrial-700 rounded p-3 border border-industrial-500">
          <div className="text-xs text-industrial-300 mb-1">功能码: 0x03 (读取保持寄存器)</div>
          <div className="text-xs font-mono text-accent">
            {`请求帧: ${slaveAddress.toString(16).padStart(2, '0').toUpperCase()} 03 ${(startAddress >> 8 & 0xFF).toString(16).padStart(2, '0').toUpperCase()} ${(startAddress & 0xFF).toString(16).padStart(2, '0').toUpperCase()} ${(quantity >> 8 & 0xFF).toString(16).padStart(2, '0').toUpperCase()} ${(quantity & 0xFF).toString(16).padStart(2, '0').toUpperCase()} [CRC16]`}
          </div>
        </div>

        <button
          onClick={handleSend}
          disabled={!isConnected || sending}
          className="w-full py-2 px-4 rounded font-semibold bg-accent hover:bg-green-400 text-industrial-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? '发送中...' : '发送命令'}
        </button>

        <div className="text-xs text-industrial-400">
          <p>• 使用 Chrome 浏览器支持 Web Serial API</p>
          <p>• 点击"连接串口"选择设备端口</p>
          <p>• 配置正确的波特率等参数后连接</p>
        </div>
      </div>
    </div>
  );
}
