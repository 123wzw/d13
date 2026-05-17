import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { DeviceData, ParsedSensorData } from '../types';

interface DashboardProps {
  sensorData: ParsedSensorData;
  historyData: DeviceData[];
  isConnected: boolean;
}

export function Dashboard({ sensorData, historyData, isConnected }: DashboardProps) {
  const chartData = historyData.slice(-20).map((d, index) => ({
    name: index + 1,
    value: d.value,
    time: new Date(d.timestamp).toLocaleTimeString(),
  }));

  return (
    <div className="bg-industrial-800 rounded-lg p-4 border border-industrial-600">
      <h3 className="text-lg font-semibold mb-4 text-accent">实时数据仪表盘</h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-industrial-700 rounded-lg p-4 border border-industrial-500">
          <div className="text-sm text-industrial-300 mb-1">温度</div>
          <div className="text-2xl font-bold text-white">
            {sensorData.temperature?.toFixed(2) || '--'}
            <span className="text-sm text-industrial-300 ml-1">°C</span>
          </div>
        </div>

        <div className="bg-industrial-700 rounded-lg p-4 border border-industrial-500">
          <div className="text-sm text-industrial-300 mb-1">电压</div>
          <div className="text-2xl font-bold text-white">
            {sensorData.voltage?.toFixed(2) || '--'}
            <span className="text-sm text-industrial-300 ml-1">V</span>
          </div>
        </div>

        <div className="bg-industrial-700 rounded-lg p-4 border border-industrial-500">
          <div className="text-sm text-industrial-300 mb-1">电流</div>
          <div className="text-2xl font-bold text-white">
            {sensorData.current?.toFixed(2) || '--'}
            <span className="text-sm text-industrial-300 ml-1">A</span>
          </div>
        </div>

        <div className="bg-industrial-700 rounded-lg p-4 border border-industrial-500">
          <div className="text-sm text-industrial-300 mb-1">湿度</div>
          <div className="text-2xl font-bold text-white">
            {sensorData.humidity?.toFixed(2) || '--'}
            <span className="text-sm text-industrial-300 ml-1">%</span>
          </div>
        </div>
      </div>

      <div className="h-64 bg-industrial-700 rounded-lg p-4 border border-industrial-500">
        <h4 className="text-sm text-industrial-300 mb-2">数据趋势</h4>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334e68" />
            <XAxis dataKey="name" stroke="#829ab1" fontSize={12} />
            <YAxis stroke="#829ab1" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#243b53',
                border: '1px solid #486581',
                borderRadius: '4px',
              }}
              labelStyle={{ color: '#e0e6ed' }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#00ff88"
              strokeWidth={2}
              dot={{ fill: '#00ff88', r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-accent animate-pulse' : 'bg-error'}`} />
        <span className="text-xs text-industrial-300">
          {isConnected ? '数据采集中...' : '等待连接'}
        </span>
      </div>
    </div>
  );
}
