export interface SerialConfig {
  baudRate: number;
  dataBits: number;
  stopBits: number;
  parity: ParityType;
}

export type ParityType = 'none' | 'even' | 'odd';

export interface ModbusRequest {
  slaveAddress: number;
  functionCode: number;
  startAddress: number;
  quantity: number;
}

export interface ModbusResponse {
  slaveAddress: number;
  functionCode: number;
  byteCount: number;
  data: number[];
  crc: number;
  isValid: boolean;
}

export interface DeviceData {
  deviceId: number;
  registerAddress: number;
  value: number;
  dataType: string;
  rawHex: string;
  timestamp: string;
}

export interface SerialLog {
  type: 'tx' | 'rx' | 'info' | 'error';
  message: string;
  hexData?: string;
  timestamp: string;
}

export interface ParsedSensorData {
  temperature?: number;
  voltage?: number;
  current?: number;
  humidity?: number;
}
