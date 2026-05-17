import type { ModbusRequest, ModbusResponse } from '../types';

export function calculateCRC16(data: number[]): number {
  let crc = 0xFFFF;
  
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i] & 0xFF;
    
    for (let j = 0; j < 8; j++) {
      if (crc & 0x0001) {
        crc = ((crc >>> 1) ^ 0xA001) & 0xFFFF;
      } else {
        crc = (crc >>> 1) & 0xFFFF;
      }
    }
  }
  
  return crc & 0xFFFF;
}

export function buildModbusRTU(request: ModbusRequest): number[] {
  const pdu: number[] = [
    request.slaveAddress,
    request.functionCode,
    (request.startAddress >> 8) & 0xFF,
    request.startAddress & 0xFF,
    (request.quantity >> 8) & 0xFF,
    request.quantity & 0xFF,
  ];
  
  const crc = calculateCRC16(pdu);
  pdu.push(crc & 0xFF, (crc >> 8) & 0xFF);
  
  return pdu;
}

export function parseModbusRTU(response: number[]): ModbusResponse | null {
  if (!response || response.length < 5) {
    return null;
  }
  
  const slaveAddress = response[0] & 0xFF;
  const functionCode = response[1] & 0xFF;
  
  if (functionCode & 0x80) {
    const exceptionCode = response[2] & 0xFF;
    const crcLow = response[3] & 0xFF;
    const crcHigh = response[4] & 0xFF;
    return {
      slaveAddress,
      functionCode,
      byteCount: 1,
      data: [exceptionCode],
      crc: crcLow | (crcHigh << 8),
      isValid: false,
    };
  }
  
  const byteCount = response[2] & 0xFF;
  const expectedLength = 3 + byteCount + 2;
  
  if (response.length < expectedLength) {
    return null;
  }
  
  const data = response.slice(3, 3 + byteCount).map(b => b & 0xFF);
  const crcIndex = 3 + byteCount;
  const crcLow = response[crcIndex] & 0xFF;
  const crcHigh = response[crcIndex + 1] & 0xFF;
  
  const receivedCRC = crcLow | (crcHigh << 8);
  const calculatedCRC = calculateCRC16(response.slice(0, crcIndex));
  
  return {
    slaveAddress,
    functionCode,
    byteCount,
    data,
    crc: receivedCRC,
    isValid: (receivedCRC & 0xFFFF) === (calculatedCRC & 0xFFFF),
  };
}

export function bytesToHex(bytes: number[]): string {
  return bytes.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
}

export function hexToBytes(hex: string): number[] {
  const cleanHex = hex.replace(/\s/g, '');
  const bytes: number[] = [];
  
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes.push(parseInt(cleanHex.substr(i, 2), 16));
  }
  
  return bytes;
}

export function parseRegisterValue(data: number[], registerIndex: number, dataType: string = 'uint16'): number {
  const startIdx = registerIndex * 2;
  
  if (startIdx + 1 >= data.length) {
    return 0;
  }
  
  const highByte = data[startIdx];
  const lowByte = data[startIdx + 1];
  
  switch (dataType) {
    case 'int16': {
      const value = (highByte << 8) | lowByte;
      return value > 0x7FFF ? value - 0x10000 : value;
    }
    case 'uint16':
      return (highByte << 8) | lowByte;
    case 'int32': {
      if (startIdx + 3 >= data.length) return 0;
      const value = (data[startIdx] << 24) | (data[startIdx + 1] << 16) |
                    (data[startIdx + 2] << 8) | data[startIdx + 3];
      return value;
    }
    case 'float': {
      if (startIdx + 3 >= data.length) return 0;
      const buffer = new ArrayBuffer(4);
      const view = new DataView(buffer);
      view.setUint8(0, data[startIdx]);
      view.setUint8(1, data[startIdx + 1]);
      view.setUint8(2, data[startIdx + 2]);
      view.setUint8(3, data[startIdx + 3]);
      return view.getFloat32(0, false);
    }
    default:
      return (highByte << 8) | lowByte;
  }
}

export function buildReadHoldingRegisters(
  slaveAddress: number,
  startAddress: number,
  quantity: number
): number[] {
  return buildModbusRTU({
    slaveAddress,
    functionCode: 0x03,
    startAddress,
    quantity,
  });
}
