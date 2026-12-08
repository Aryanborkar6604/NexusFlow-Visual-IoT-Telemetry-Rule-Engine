const apiBase = process.env.NEXUS_API_URL ?? 'http://localhost:4000';
const deviceKey = process.env.NEXUS_DEVICE_KEY;
const sensorId = process.env.NEXUS_SENSOR_ID;
const field = process.env.NEXUS_MEASUREMENT ?? 'temperature';
const intervalMs = Number(process.env.NEXUS_INTERVAL_MS ?? 2000);
const startValue = Number(process.env.NEXUS_START_VALUE ?? 72.4);

if (!deviceKey) throw new Error('Set NEXUS_DEVICE_KEY to a device key created in NexusFlow.');
if (!sensorId || sensorId.length > 128) throw new Error('Set NEXUS_SENSOR_ID to the sensor assigned to this device key.');
if (!/^[a-zA-Z0-9_-]{1,128}$/.test(field)) throw new Error('NEXUS_MEASUREMENT must use letters, numbers, underscores, or hyphens.');
if (!Number.isInteger(intervalMs) || intervalMs < 250 || intervalMs > 3_600_000) throw new Error('NEXUS_INTERVAL_MS must be between 250 and 3600000.');
if (!Number.isFinite(startValue)) throw new Error('NEXUS_START_VALUE must be a finite number.');

let endpoint;
try {
  const base = new URL(apiBase);
  if (!['http:', 'https:'].includes(base.protocol)) throw new Error();
  endpoint = `${base.toString().replace(/\/+$/, '')}/api/telemetry`;
} catch {
  throw new Error('NEXUS_API_URL must be a valid HTTP or HTTPS URL.');
}

let stopped = false;
let wakeTimer;
let activeRequest;
const stop = () => {
  stopped = true;
  activeRequest?.abort();
  wakeTimer?.();
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

class TelemetryRequestError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message);
    this.retryable = retryable;
  }
}

const wait = (milliseconds) => new Promise((resolve) => {
  const timer = setTimeout(() => { wakeTimer = undefined; resolve(); }, milliseconds);
  wakeTimer = () => { clearTimeout(timer); wakeTimer = undefined; resolve(); };
});

async function sendReading(value) {
  activeRequest = new AbortController();
  const timeout = setTimeout(() => activeRequest?.abort(), 10_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device-key': deviceKey },
      body: JSON.stringify({
        sensorId,
        deviceId: sensorId,
        timestamp: new Date().toISOString(),
        measurements: { [field]: Number(value.toFixed(2)) },
      }),
      signal: activeRequest.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new TelemetryRequestError(result?.error ?? `Telemetry request failed (${response.status}).`, {
      retryable: response.status === 408 || response.status === 429 || response.status >= 500,
    });
    console.info(`${new Date().toLocaleTimeString()}  ${sensorId}  ${field}=${value.toFixed(2)}  accepted=${result?.accepted ?? 1}`);
  } finally {
    clearTimeout(timeout);
    activeRequest = undefined;
  }
}

console.info(`Sending ${field} readings for ${sensorId} to ${endpoint}. Press Ctrl+C to stop.`);
let value = startValue;
let retryDelayMs = 1000;
try {
  while (!stopped) {
    try {
      await sendReading(value);
      retryDelayMs = 1000;
    } catch (error) {
      if (stopped) break;
      if (error instanceof TelemetryRequestError && !error.retryable) throw error;
      console.warn(`Telemetry send failed: ${error.message}. Retrying in ${retryDelayMs / 1000}s.`);
      await wait(retryDelayMs);
      retryDelayMs = Math.min(retryDelayMs * 2, 30_000);
      continue;
    }
    if (stopped) break;
    value += (Math.random() - 0.5) * 0.8;
    await wait(intervalMs);
  }
} finally {
  process.removeListener('SIGINT', stop);
  process.removeListener('SIGTERM', stop);
  console.info('Device simulator stopped.');
}
