const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'modbus.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS device_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL,
    register_address INTEGER NOT NULL,
    value REAL NOT NULL,
    data_type TEXT NOT NULL,
    raw_hex TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS serial_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    baud_rate INTEGER NOT NULL,
    data_bits INTEGER NOT NULL,
    stop_bits INTEGER NOT NULL,
    parity TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    hex_data TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const insertDeviceData = db.prepare(`
  INSERT INTO device_data (device_id, register_address, value, data_type, raw_hex, timestamp)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const getDeviceData = db.prepare(`
  SELECT * FROM device_data
  ORDER BY timestamp DESC
  LIMIT ?
`);

const getDeviceDataByDeviceId = db.prepare(`
  SELECT * FROM device_data
  WHERE device_id = ?
  ORDER BY timestamp DESC
  LIMIT ?
`);

const insertLog = db.prepare(`
  INSERT INTO logs (type, message, hex_data)
  VALUES (?, ?, ?)
`);

const getLogs = db.prepare(`
  SELECT * FROM logs
  ORDER BY timestamp DESC
  LIMIT ?
`);

module.exports = {
  db,
  insertDeviceData,
  getDeviceData,
  getDeviceDataByDeviceId,
  insertLog,
  getLogs,
};
