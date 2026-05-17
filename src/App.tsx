import React, { useState, useCallback, useEffect } from 'react';
import { useSerial } from './hooks/useSerial';
import { SerialConfig } from './components/SerialConfig';
import { ModbusPanel } from './components/ModbusPanel';
import { Dashboard } from './components/Dashboard';
import { SerialConsole } from './components/SerialConsole';
import { OfflineStatus } from './components/OfflineStatus';
import { buildReadHoldingRegisters, parseModbusRTU, parseRegisterValue } from './serial/protocol';
import { offlineCache } from './utils/offlineCache';
import type { ModbusResponse, DeviceData, ParsedSensorData } from './types';

function App() {
  const { isConnected, config, logs, connect, disconnect, sendData, readData, setConfig, clearLogs } = useSerial();
  const [historyData, setHistoryData] = useState<DeviceData[]>([]);
  const [sensorData, setSensorData] = useState<ParsedSensorData>({});
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    offlineCache.init().catch(console.error);

    const interval = setInterval(() => {
      if (navigator.onLine) {
        offlineCache.batchSendPendingRequests();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const sendBatchToBackend = useCallback(async (batch: DeviceData[]) => {
    try {
      const response = await fetch('http://localhost:3001/api/data/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: batch }),
      });

      if (response.ok) {
        if (!backendConnected) {
          setBackendConnected(true);
        }
        return true;
      }
    } catch {
      if (backendConnected) {
        setBackendConnected(false);
      }
    }

    await offlineCache.addRequestsBatch(batch);
    return false;
  }, [backendConnected]);

  const sendDataToBackend = useCallback(async (data: DeviceData) => {
    try {
      const response = await fetch('http://localhost:3001/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        if (!backendConnected) {
          setBackendConnected(true);
        }
        return;
      }
    } catch {
      if (backendConnected) {
        setBackendConnected(false);
      }
    }

    await offlineCache.addRequest(data);
  }, [backendConnected]);

  const handleSendCommand = useCallback(async (
    slaveAddress: number,
    startAddress: number,
    quantity: number
  ): Promise<ModbusResponse | null> => {
    const command = buildReadHoldingRegisters(slaveAddress, startAddress, quantity);
    const sent = await sendData(command);

    if (!sent) {
      return null;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
    const response = await readData(500);

    if (!response || response.length === 0) {
      return null;
    }

    let parsed = parseModbusRTU(response);
    
    if (!parsed || !parsed.isValid) {
      for (let offset = 1; offset <= 3 && (!parsed || !parsed.isValid); offset++) {
        if (response.length > offset + 5) {
          parsed = parseModbusRTU(response.slice(offset));
        }
      }
    }

    if (parsed && parsed.isValid) {
      const temperature = parsed.data.length >= 2 ? parseRegisterValue(parsed.data, 0, 'uint16') / 10 : 0;
      const voltage = parsed.data.length >= 4 ? parseRegisterValue(parsed.data, 1, 'uint16') / 100 : 0;
      const current = parsed.data.length >= 6 ? parseRegisterValue(parsed.data, 2, 'uint16') / 1000 : 0;
      const humidity = parsed.data.length >= 8 ? parseRegisterValue(parsed.data, 3, 'uint16') / 10 : 0;

      const newSensorData: ParsedSensorData = {
        temperature: isFinite(temperature) && temperature > 0 ? temperature : undefined,
        voltage: isFinite(voltage) && voltage > 0 ? voltage : undefined,
        current: isFinite(current) && current > 0 ? current : undefined,
        humidity: isFinite(humidity) && humidity > 0 ? humidity : undefined,
      };

      setSensorData(newSensorData);

      const deviceData: DeviceData = {
        deviceId: slaveAddress,
        registerAddress: startAddress,
        value: (temperature || voltage || 0),
        dataType: 'temperature',
        rawHex: response.map(b => b.toString(16).padStart(2, '0')).join(' '),
        timestamp: new Date().toISOString(),
      };

      setHistoryData(prev => [...prev.slice(-100), deviceData]);
      sendDataToBackend(deviceData);
    }

    return parsed;
  }, [sendData, readData, sendDataToBackend]);

  const handleConnect = async () => {
    await connect();
  };

  return (
    <div className="min-h-screen bg-industrial-900 text-white">
      <header className="bg-industrial-800 border-b border-industrial-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-accent">Modbus RTU 网关配置工具</h1>
            <p className="text-sm text-industrial-300 mt-1">通过 Web Serial API 直接与串口设备通信</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-accent' : 'bg-error'}`} />
              <span className="text-xs text-industrial-300">后端服务</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-accent animate-pulse' : 'bg-error'}`} />
              <span className="text-xs text-industrial-300">串口 {isConnected ? '已连接' : '未连接'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <SerialConfig
              config={config}
              isConnected={isConnected}
              onConfigChange={setConfig}
              onConnect={handleConnect}
              onDisconnect={disconnect}
            />
            <OfflineStatus />
            <ModbusPanel
              isConnected={isConnected}
              onSendCommand={handleSendCommand}
            />
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Dashboard
              sensorData={sensorData}
              historyData={historyData}
              isConnected={isConnected}
            />
            <SerialConsole
              logs={logs}
              onClear={clearLogs}
            />
          </div>
        </div>

        <div className="mt-6 bg-industrial-800 rounded-lg p-4 border border-industrial-600">
          <h3 className="text-sm font-semibold text-accent mb-3">使用说明</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-industrial-300">
            <div>
              <h4 className="font-semibold text-white mb-1">1. 连接串口</h4>
              <p>配置波特率、数据位等参数，点击"连接串口"，选择对应的串口设备（如 COM3 或 /dev/ttyUSB0）。</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-1">2. 发送 Modbus 命令</h4>
              <p>配置从站地址、起始寄存器地址和寄存器数量，点击"发送命令"读取保持寄存器数据。</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-1">3. 查看数据</h4>
              <p>解析后的数据将显示在仪表盘中，包括温度、电压、电流等。数据会自动发送到后端服务存储。</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
