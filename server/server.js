const express = require('express');
const cors = require('cors');
const dataRoutes = require('./routes/data');

const app = express();
const PORT = process.env.PORT || 3001;

const requestQueue = [];
const isProcessing = false;
const BATCH_SIZE = 50;
const PROCESS_INTERVAL = 100;

let insertDeviceData = null;
let dbModule = null;

const processQueue = async () => {
  if (isProcessing || requestQueue.length === 0) {
    return;
  }

  if (!insertDeviceData || !dbModule) {
    dbModule = require('./db');
    insertDeviceData = dbModule.insertDeviceData;
  }

  if (!insertDeviceData) {
    setTimeout(processQueue, PROCESS_INTERVAL);
    return;
  }

  let processing = true;
  while (processing && requestQueue.length > 0) {
    const batch = requestQueue.splice(0, BATCH_SIZE);
    
    try {
      const insert = dbModule.db.prepare(`
        INSERT INTO device_data (device_id, register_address, value, data_type, raw_hex, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const insertMany = dbModule.db.transaction((datas) => {
        for (const data of datas) {
          insert.run(
            data.deviceId,
            data.registerAddress || 0,
            data.value,
            data.dataType || 'unknown',
            data.rawHex || '',
            data.timestamp || new Date().toISOString()
          );
        }
      });
      
      insertMany(batch);
    } catch (error) {
      console.error('Batch insert error:', error.message);
      for (const data of batch) {
        try {
          insertDeviceData.run(
            data.deviceId,
            data.registerAddress || 0,
            data.value,
            data.dataType || 'unknown',
            data.rawHex || ''
          );
        } catch (e) {
        }
      }
    }
    
    processing = requestQueue.length > 0;
    if (processing) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }
};

setInterval(processQueue, PROCESS_INTERVAL);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Request-Start', Date.now().toString());
  next();
});

app.use('/api/data', dataRoutes);
app.locals.requestQueue = requestQueue;

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Modbus RTU Gateway Server is running',
    timestamp: new Date().toISOString(),
    queueLength: requestQueue.length,
  });
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   Modbus RTU Gateway Backend Server                      ║
║                                                          ║
║   Port: ${PORT}                                               ║
║   Status: Running                                        ║
║   Batch Size: ${BATCH_SIZE}                                        ║
║   Process Interval: ${PROCESS_INTERVAL}ms                               ║
║                                                          ║
║   API Endpoints:                                         ║
║   GET  /api/health          - Health check              ║
║   POST /api/data            - Save device data          ║
║   GET  /api/data            - Get device data           ║
║   POST /api/data/batch      - Batch save device data    ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);
});
