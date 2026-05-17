const express = require('express');
const { getDeviceData, getDeviceDataByDeviceId } = require('../db');

const router = express.Router();

router.post('/', (req, res) => {
  try {
    const { deviceId, registerAddress, value, dataType, rawHex, timestamp } = req.body;

    if (deviceId === undefined || value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: deviceId and value are required',
      });
    }

    const requestQueue = req.app.locals.requestQueue;
    if (requestQueue) {
      requestQueue.push({
        deviceId,
        registerAddress: registerAddress || 0,
        value,
        dataType: dataType || 'unknown',
        rawHex: rawHex || '',
        timestamp: timestamp || new Date().toISOString(),
      });

      if (requestQueue.length > 10000) {
        requestQueue.splice(0, 1000);
      }
    }

    res.json({
      success: true,
      queued: true,
      queueLength: requestQueue ? requestQueue.length : 0,
    });
  } catch (error) {
    console.error('Error queuing device data:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.post('/batch', (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({
        success: false,
        error: 'Data must be an array',
      });
    }

    const requestQueue = req.app.locals.requestQueue;
    let queuedCount = 0;

    if (requestQueue) {
      for (const item of data) {
        if (item.deviceId !== undefined && item.value !== undefined) {
          requestQueue.push({
            deviceId: item.deviceId,
            registerAddress: item.registerAddress || 0,
            value: item.value,
            dataType: item.dataType || 'unknown',
            rawHex: item.rawHex || '',
            timestamp: item.timestamp || new Date().toISOString(),
          });
          queuedCount++;
        }
      }

      if (requestQueue.length > 10000) {
        requestQueue.splice(0, 1000);
      }
    }

    res.json({
      success: true,
      queued: queuedCount,
      queueLength: requestQueue ? requestQueue.length : 0,
    });
  } catch (error) {
    console.error('Error queuing batch data:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

router.get('/', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const deviceId = req.query.deviceId ? parseInt(req.query.deviceId) : null;

    let data;
    if (deviceId) {
      data = getDeviceDataByDeviceId.all(deviceId, limit);
    } else {
      data = getDeviceData.all(limit);
    }

    res.json({
      success: true,
      data,
      total: data.length,
      queueLength: req.app.locals.requestQueue ? req.app.locals.requestQueue.length : 0,
    });
  } catch (error) {
    console.error('Error getting device data:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
