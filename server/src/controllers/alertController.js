
import { alertEngine } from '../alerts/alertEngine.js';
import { Alert } from '../models/Alert.js';
import { isDbConnected } from '../config/db.js';
import { ingestReading } from '../ingestion/ingestionService.js';
import { updateDeviceReading } from './deviceController.js';

let socketServerRef = null;

const DEFAULT_FACTORY_ID = 'FACTORY_01';
const DEFAULT_DEVICE_ID = 'TURBINE_001';
const DEFAULT_TEMPERATURE = 92.5;

const MIN_TEMPERATURE = -50;
const MAX_TEMPERATURE = 250;
const MAX_ALERT_LIMIT = 200;

// Set Socket.IO server reference
export function setAlertSocketServer(server) {
  socketServerRef = server;
}

// Get recent alerts
export async function getAlerts(req, res) {
  try {
    const factoryId = req.user?.factoryId || DEFAULT_FACTORY_ID;

    // Validate requested limit
    const rawLimit = req.query.limit;
    const requestedLimit =
      rawLimit === undefined ? 50 : Number(rawLimit);

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, MAX_ALERT_LIMIT)
        : 50;

    let alerts;

    if (isDbConnected()) {
      // Retrieve alerts from MongoDB
      alerts = await Alert.find({ factoryId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
    } else {
      // Retrieve alerts from in-memory storage
      alerts = alertEngine
        .getRecentAlerts(MAX_ALERT_LIMIT)
        .filter((alert) => alert.factoryId === factoryId)
        .slice(0, limit);
    }

    return res.status(200).json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (err) {
    console.error(
      '[AlertController] Failed to fetch alerts:',
      err.message
    );

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch alerts',
    });
  }
}

// Trigger a simulated temperature spike
export async function triggerDemoSpike(req, res) {
  try {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body
        : {};

    const deviceId = body.deviceId ?? DEFAULT_DEVICE_ID;
    const temperature =
      body.temperature ?? DEFAULT_TEMPERATURE;

    // Validate device ID
    if (
      typeof deviceId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,50}$/.test(deviceId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid device ID',
      });
    }

    // Reject empty or invalid temperature values
    if (
      temperature === '' ||
      typeof temperature === 'boolean' ||
      !Number.isFinite(Number(temperature))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Temperature must be a valid number',
      });
    }

    const numericTemperature = Number(temperature);

    // Validate temperature range
    if (
      numericTemperature < MIN_TEMPERATURE ||
      numericTemperature > MAX_TEMPERATURE
    ) {
      return res.status(400).json({
        success: false,
        message: `Temperature must be between ${MIN_TEMPERATURE}°C and ${MAX_TEMPERATURE}°C`,
      });
    }

    const factoryId =
      req.user?.factoryId || DEFAULT_FACTORY_ID;

    // Create simulated telemetry reading
    const spikeReading = {
      deviceId,
      factoryId,
      temperature: numericTemperature,
      pressure: 135,
      humidity: 44,
      timestamp: new Date().toISOString(),
    };

    // Send reading through the telemetry pipeline
    const processed = ingestReading(
      spikeReading,
      socketServerRef
    );

    // Update latest device reading
    updateDeviceReading(processed);

    console.log(
      `[AlertController] Demo spike injected: ${deviceId} - ${numericTemperature}°C`
    );

    return res.status(202).json({
      success: true,
      message: `Simulated temperature spike injected successfully for ${deviceId}`,
      reading: processed,
    });
  } catch (err) {
    console.error(
      '[AlertController] Failed to trigger demo spike:',
      err.message
    );

    return res.status(500).json({
      success: false,
      message: 'Failed to trigger test spike',
    });
  }
}
