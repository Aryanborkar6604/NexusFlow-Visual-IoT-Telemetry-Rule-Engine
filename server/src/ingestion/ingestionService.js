
import { Subject } from 'rxjs';
import { Telemetry } from '../models/Telemetry.js';
import { isDbConnected } from '../config/db.js';

// In-memory RxJS streams, one stream per device
const deviceStreams = new Map();

const DEFAULT_FACTORY_ID = 'FACTORY_01';

const ALLOWED_FIELDS = [
  'temperature',
  'pressure',
  'humidity',
];

/**
 * Validate device ID
 */
function validateDeviceId(deviceId) {
  if (
    typeof deviceId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,50}$/.test(deviceId)
  ) {
    throw new Error('Invalid or missing deviceId');
  }
}

/**
 * Validate factory ID
 */
function validateFactoryId(factoryId) {
  if (
    typeof factoryId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,50}$/.test(factoryId)
  ) {
    throw new Error('Invalid factoryId');
  }
}

/**
 * Convert and validate sensor values
 */
function validateSensorValue(value, field) {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (
    typeof value === 'boolean' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    throw new Error(`Invalid ${field} value`);
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    throw new Error(`${field} must be a valid finite number`);
  }

  return numericValue;
}

/**
 * Validate timestamp
 */
function validateTimestamp(timestamp) {
  const date = timestamp === undefined
    ? new Date()
    : new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid telemetry timestamp');
  }

  return date;
}

/**
 * Returns or creates an RxJS Subject for a device
 */
export function getOrCreateDeviceStream(deviceId) {
  validateDeviceId(deviceId);

  if (!deviceStreams.has(deviceId)) {
    deviceStreams.set(deviceId, new Subject());
  }

  return deviceStreams.get(deviceId);
}

/**
 * Ingest a telemetry reading.
 *
 * 1. Validates incoming sensor data.
 * 2. Pushes data into the RxJS stream.
 * 3. Broadcasts readings through Socket.IO.
 * 4. Saves readings asynchronously in MongoDB.
 */
export function ingestReading(reading, socketServer = null) {
  // Validate request body
  if (
    !reading ||
    typeof reading !== 'object' ||
    Array.isArray(reading)
  ) {
    throw new Error('Invalid telemetry reading');
  }

  const {
    deviceId,
    factoryId = DEFAULT_FACTORY_ID,
    timestamp,
  } = reading;

  validateDeviceId(deviceId);
  validateFactoryId(factoryId);

  // Validate timestamp
  const validTimestamp = validateTimestamp(timestamp);

  // Validate sensor measurements
  const measurements = {};

  for (const field of ALLOWED_FIELDS) {
    measurements[field] = validateSensorValue(
      reading[field],
      field
    );
  }

  // At least one sensor value is required
  const hasValidMeasurement = ALLOWED_FIELDS.some(
    (field) => measurements[field] !== undefined
  );

  if (!hasValidMeasurement) {
    throw new Error('At least one valid sensor measurement is required');
  }

  // Create clean telemetry payload
  const payload = {
    deviceId,
    factoryId,
    timestamp: validTimestamp,
    ...measurements,
  };

  // 1. Push reading into the RxJS stream
  const stream$ = getOrCreateDeviceStream(deviceId);

  stream$.next(payload);

  // 2. Broadcast telemetry through Socket.IO
  if (
    socketServer &&
    typeof socketServer.emitToFactory === 'function'
  ) {
    try {
      socketServer.emitToFactory(
        factoryId,
        'telemetry:update',
        payload
      );
    } catch (error) {
      console.error(
        '[Ingestion] Socket broadcast failed:',
        error.message
      );
    }
  }

  // 3. Persist telemetry asynchronously in MongoDB
  if (isDbConnected()) {
    const telemetryDocument = {
      timestamp: payload.timestamp,
      metadata: {
        deviceId: payload.deviceId,
        factoryId: payload.factoryId,
      },
      temperature: payload.temperature,
      pressure: payload.pressure,
      humidity: payload.humidity,
    };

    void Telemetry.create(telemetryDocument).catch((error) => {
      console.error(
        `[Ingestion] MongoDB persistence failed for ${deviceId}:`,
        error.message
      );
    });
  }

  return payload;
}
