import http from 'node:http';
import { ObjectId } from 'mongodb';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { WebSocket, WebSocketServer } from 'ws';
import { Subject } from 'rxjs';
import { createDeviceKey, hashDeviceKey } from './deviceKeys.js';
import { config } from './config.js';
import { closeDatabase, getDb } from './db.js';
import { readToken, registerAuthRoutes, requireAuth } from './auth.js';
import { compileRuleGraph, RuleValidationError, validateRuleGraph } from './rules.js';

const telemetryBody = (point) => {
  if (!point || typeof point !== 'object' || Array.isArray(point)) throw new TelemetryValidationError('Telemetry point must be an object');
  if (typeof point.sensorId !== 'string' || !point.sensorId.trim() || point.sensorId.length > 128) throw new TelemetryValidationError('sensorId is required and must be at most 128 characters');
  if (!point.measurements || typeof point.measurements !== 'object' || Array.isArray(point.measurements) || !Object.keys(point.measurements).length) throw new TelemetryValidationError('measurements must contain numeric fields');
  for (const [key, value] of Object.entries(point.measurements)) if (!/^[a-zA-Z0-9_-]{1,128}$/.test(key) || typeof value !== 'number' || !Number.isFinite(value)) throw new TelemetryValidationError('Measurement names must use letters, numbers, underscores, or hyphens and values must be finite numbers');
  const timestamp = point.timestamp === undefined ? new Date() : new Date(point.timestamp);
  if (Number.isNaN(timestamp.getTime())) throw new TelemetryValidationError('timestamp must be a valid date');
  return {
    timestamp,
    meta: { ownerId: '', sensorId: point.sensorId.trim(), deviceId: typeof point.deviceId === 'string' ? point.deviceId.slice(0, 128) : undefined, siteId: typeof point.siteId === 'string' ? point.siteId.slice(0, 128) : undefined },
    measurements: point.measurements,
  };
};

class TelemetryValidationError extends Error {}

const ownsId = (value) => ObjectId.isValid(value) ? new ObjectId(value) : null;

export async function createServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 256 * 1024 });
  const clients = new Set();
  const telemetryEvents = new Subject();
  const compiledRules = new Map();
  const publish = (event) => {
    const message = JSON.stringify(event);
    for (const socket of clients) {
      if (socket.userId !== event.ownerId || socket.readyState !== WebSocket.OPEN) continue;
      if (event.type === 'telemetry' && socket.subscribedSensorId && socket.subscribedSensorId !== '*' && socket.subscribedSensorId !== event.data.sensorId) continue;
      if (socket.bufferedAmount > 1024 * 1024) { socket.close(1013, 'Client cannot keep up'); continue; }
      socket.send(message);
    }
  };

  const deliverAlert = async ({ ownerId, rule, node, telemetry, measurements }) => {
    const alert = {
      ownerId: new ObjectId(ownerId), ruleId: rule._id, ruleName: rule.name,
      sensorId: telemetry.meta.sensorId, timestamp: new Date(),
      measurements,
      message: String(node.data.message || `${node.data.title || rule.name} was triggered`),
      channel: node.data.webhookUrl ? 'webhook' : 'sms', status: 'mocked', resolutionStatus: 'open',
      recipient: node.data.webhookUrl || node.data.phone || null,
    };
    const result = await getDb().collection('alerts').insertOne(alert);
    publish({ type: 'alert', ownerId, data: { ...alert, _id: result.insertedId.toString(), ownerId: undefined, ruleId: String(rule._id) } });
  };

  const loadInitialHistory = async (rule) => {
    const history = {};
    const { nodes, source } = validateRuleGraph(rule.graph);
    for (const node of nodes.filter((item) => item.type === 'movingAverage')) {
      const window = Number(node.data.window ?? 5);
      if (window <= 1) { history[node.id] = []; continue; }
      try {
        let field = node.data.field ?? source.data.field;
        const projection = field ? { [`measurements.${field}`]: 1, timestamp: 1 } : { measurements: 1, timestamp: 1 };
        const samples = await getDb().collection('telemetry')
          .find({ 'meta.ownerId': rule.ownerId.toString(), 'meta.sensorId': source.data.sensorId }, { projection })
          .sort({ timestamp: -1 }).limit(window - 1).toArray();
        field ??= Object.keys(samples[0]?.measurements ?? {})[0];
        history[node.id] = field ? samples.reverse().map((sample) => sample.measurements?.[field]).filter(Number.isFinite) : [];
      } catch (error) {
        console.error(`Could not seed moving average ${node.id} for rule ${rule._id}`, error);
        history[node.id] = [];
      }
    }
    return history;
  };

  const installRule = async (rule) => {
    const id = rule._id.toString();
    compiledRules.get(id)?.close();
    compiledRules.delete(id);
    if (!rule.enabled) return;
    try {
      const initialHistory = await loadInitialHistory(rule);
      const pipeline = compileRuleGraph(rule.graph, {
        ownerId: rule.ownerId.toString(), telemetry$: telemetryEvents, initialHistory,
        onAlert: (event) => deliverAlert({ ...event, ownerId: rule.ownerId.toString(), rule }),
      });
      compiledRules.set(id, pipeline);
    } catch (error) {
      console.error(`Could not compile rule ${id}`, error);
    }
  };

  const ingestPoint = async (ownerId, input) => {
    const row = telemetryBody(input);
    row.meta.ownerId = ownerId;
    await getDb().collection('telemetry').insertOne(row);
    publish({ type: 'telemetry', ownerId, data: { sensorId: row.meta.sensorId, deviceId: row.meta.deviceId, timestamp: row.timestamp, measurements: row.measurements } });
    telemetryEvents.next({ ownerId, telemetry: row });
    return row;
  };

  const ingestBatch = async (ownerId, inputs) => {
    const rows = inputs.map(telemetryBody);
    rows.forEach((row) => { row.meta.ownerId = ownerId; });
    await getDb().collection('telemetry').insertMany(rows, { ordered: true });
    rows.forEach((row) => {
      publish({ type: 'telemetry', ownerId, data: { sensorId: row.meta.sensorId, deviceId: row.meta.deviceId, timestamp: row.timestamp, measurements: row.measurements } });
      telemetryEvents.next({ ownerId, telemetry: row });
    });
    return rows;
  };

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.allowedOrigin.split(',').map((origin) => origin.trim()), credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
  registerAuthRoutes(app);

  app.use('/api', (req, res, next) => {
    if (req.method === 'POST' && req.path === '/telemetry' && req.get('x-device-key')) return next();
    return requireAuth(req, res, next);
  });
  app.get('/api/rules', async (req, res, next) => {
    try {
      const rules = await getDb().collection('rules').find({ ownerId: new ObjectId(req.user.id) }).sort({ updatedAt: -1 }).toArray();
      res.json(rules.map(({ ownerId, ...rule }) => ({ ...rule, _id: rule._id.toString() })));
    } catch (error) { next(error); }
  });
  app.post('/api/rules', async (req, res, next) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      if (!name || name.length > 120) return res.status(400).json({ error: 'Rule name must be between 1 and 120 characters' });
      validateRuleGraph(req.body.graph);
      const document = { ownerId: new ObjectId(req.user.id), name, enabled: req.body.enabled !== false, graph: req.body.graph, updatedAt: new Date() };
      const result = await getDb().collection('rules').insertOne(document);
      const rule = { ...document, _id: result.insertedId };
      await installRule(rule);
      return res.status(201).json({ ...document, _id: result.insertedId.toString(), ownerId: undefined });
    } catch (error) {
      if (error instanceof RuleValidationError) return res.status(400).json({ error: error.message });
      return next(error);
    }
  });
  app.put('/api/rules/:id', async (req, res, next) => {
    try {
      const _id = ownsId(req.params.id);
      if (!_id) return res.status(404).json({ error: 'Rule not found' });
      const name = String(req.body?.name ?? '').trim();
      if (!name || name.length > 120) return res.status(400).json({ error: 'Rule name must be between 1 and 120 characters' });
      validateRuleGraph(req.body.graph);
      const document = { name, enabled: req.body.enabled !== false, graph: req.body.graph, updatedAt: new Date() };
      const result = await getDb().collection('rules').findOneAndUpdate({ _id, ownerId: new ObjectId(req.user.id) }, { $set: document }, { returnDocument: 'after' });
      if (!result) return res.status(404).json({ error: 'Rule not found' });
      await installRule(result);
      const { ownerId, ...rule } = result;
      return res.json({ ...rule, _id: rule._id.toString() });
    } catch (error) {
      if (error instanceof RuleValidationError) return res.status(400).json({ error: error.message });
      return next(error);
    }
  });
  app.delete('/api/rules/:id', async (req, res, next) => {
    try {
      const _id = ownsId(req.params.id);
      if (!_id) return res.status(404).json({ error: 'Rule not found' });
      const result = await getDb().collection('rules').deleteOne({ _id, ownerId: new ObjectId(req.user.id) });
      if (result.deletedCount) {
        compiledRules.get(_id.toString())?.close();
        compiledRules.delete(_id.toString());
      }
      return result.deletedCount ? res.status(204).end() : res.status(404).json({ error: 'Rule not found' });
    } catch (error) { return next(error); }
  });
  app.get('/api/device-keys', async (req, res, next) => {
    try {
      const keys = await getDb().collection('deviceKeys')
        .find({ ownerId: new ObjectId(req.user.id) }, { projection: { keyHash: 0 } })
        .sort({ createdAt: -1 }).toArray();
      return res.json(keys.map(({ ownerId, ...key }) => ({ ...key, _id: key._id.toString() })));
    } catch (error) { return next(error); }
  });
  app.post('/api/device-keys', async (req, res, next) => {
    try {
      const sensorId = typeof req.body?.sensorId === 'string' ? req.body.sensorId.trim() : '';
      if (!sensorId || sensorId.length > 128) return res.status(400).json({ error: 'sensorId is required and must be at most 128 characters' });
      const key = createDeviceKey();
      const document = {
        ownerId: new ObjectId(req.user.id), sensorId,
        keyHash: hashDeviceKey(key), createdAt: new Date(), lastUsedAt: null,
      };
      const result = await getDb().collection('deviceKeys').insertOne(document);
      return res.status(201).json({ _id: result.insertedId.toString(), sensorId, createdAt: document.createdAt, deviceKey: key });
    } catch (error) { return next(error); }
  });
  app.delete('/api/device-keys/:id', async (req, res, next) => {
    try {
      const _id = ownsId(req.params.id);
      if (!_id) return res.status(404).json({ error: 'Device key not found' });
      const result = await getDb().collection('deviceKeys').deleteOne({ _id, ownerId: new ObjectId(req.user.id) });
      return result.deletedCount ? res.status(204).end() : res.status(404).json({ error: 'Device key not found' });
    } catch (error) { return next(error); }
  });
  app.post('/api/telemetry', async (req, res, next) => {
    try {
      const rows = Array.isArray(req.body) ? req.body : [req.body];
      if (!rows.length || rows.length > config.maxTelemetryBatch) return res.status(413).json({ error: `Send between 1 and ${config.maxTelemetryBatch} telemetry points` });
      for (const row of rows) telemetryBody(row);
      let ownerId = req.user?.id;
      const deviceKey = req.get('x-device-key');
      if (deviceKey) {
        const keyRecord = await getDb().collection('deviceKeys').findOne({ keyHash: hashDeviceKey(deviceKey) });
        if (!keyRecord) return res.status(401).json({ error: 'Invalid device key' });
        if (rows.some((row) => row.sensorId.trim() !== keyRecord.sensorId)) return res.status(403).json({ error: 'Device key is not authorized for this sensor' });
        ownerId = keyRecord.ownerId.toString();
        await getDb().collection('deviceKeys').updateOne({ _id: keyRecord._id }, { $set: { lastUsedAt: new Date() } });
      }
      await ingestBatch(ownerId, rows);
      return res.status(202).json({ accepted: rows.length });
    } catch (error) {
      if (error instanceof TelemetryValidationError) return res.status(400).json({ error: error.message });
      return next(error);
    }
  });
  app.get('/api/telemetry/latest', async (req, res, next) => {
    try {
      const sensorId = String(req.query.sensorId ?? '');
      const limit = Number(req.query.limit ?? 100);
      if (!sensorId) return res.status(400).json({ error: 'sensorId is required' });
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) return res.status(400).json({ error: 'limit must be between 1 and 500' });
      const rows = await getDb().collection('telemetry').find({ 'meta.ownerId': req.user.id, 'meta.sensorId': sensorId }).sort({ timestamp: -1 }).limit(limit).toArray();
      return res.json(rows.map((row) => ({ ...row, _id: row._id.toString(), meta: { ...row.meta, ownerId: undefined } })));
    } catch (error) { return next(error); }
  });
  app.get('/api/alerts', async (req, res, next) => {
    try {
      const limit = Number(req.query.limit ?? 100);
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) return res.status(400).json({ error: 'limit must be between 1 and 500' });
      const alerts = await getDb().collection('alerts').find({ ownerId: new ObjectId(req.user.id) }).sort({ timestamp: -1 }).limit(limit).toArray();
      return res.json(alerts.map(({ ownerId, ...alert }) => ({ ...alert, _id: alert._id.toString(), ruleId: String(alert.ruleId) })));
    } catch (error) { return next(error); }
  });
  app.patch('/api/alerts/:id', async (req, res, next) => {
    try {
      const _id = ownsId(req.params.id);
      if (!_id) return res.status(404).json({ error: 'Alert not found' });
      const resolutionStatus = req.body?.resolutionStatus;
      if (!['acknowledged', 'resolved'].includes(resolutionStatus)) return res.status(400).json({ error: 'resolutionStatus must be acknowledged or resolved' });
      const ownerId = new ObjectId(req.user.id);
      const allowedPriorStatuses = resolutionStatus === 'acknowledged' ? ['open'] : ['open', 'acknowledged'];
      const statusQuery = { $or: [{ resolutionStatus: { $in: allowedPriorStatuses } }, { resolutionStatus: { $exists: false } }] };
      const timestampField = resolutionStatus === 'acknowledged' ? 'acknowledgedAt' : 'resolvedAt';
      const result = await getDb().collection('alerts').findOneAndUpdate(
        { _id, ownerId, ...statusQuery },
        { $set: { resolutionStatus, [timestampField]: new Date() } },
        { returnDocument: 'after' },
      );
      if (!result) {
        const exists = await getDb().collection('alerts').findOne({ _id, ownerId }, { projection: { _id: 1 } });
        return exists ? res.status(409).json({ error: 'Alert is already resolved or has changed status' }) : res.status(404).json({ error: 'Alert not found' });
      }
      const { ownerId: _ownerId, ...alert } = result;
      const responseAlert = { ...alert, _id: alert._id.toString(), ruleId: String(alert.ruleId) };
      publish({ type: 'alert-status', ownerId: req.user.id, data: responseAlert });
      return res.json(responseAlert);
    } catch (error) { return next(error); }
  });

  server.on('upgrade', (request, socket, head) => {
    if (new URL(request.url, 'http://localhost').pathname !== '/ws') { socket.destroy(); return; }
    wss.handleUpgrade(request, socket, head, (websocket) => wss.emit('connection', websocket, request));
  });
  wss.on('connection', (socket, request) => {
    let user;
    try { user = readToken(new URL(request.url, 'http://localhost').searchParams.get('token') ?? ''); }
    catch { socket.close(1008, 'Authentication required'); return; }
    if (clients.size >= config.maxWebSocketClients) { socket.close(1013, 'Server is at capacity'); return; }
    socket.userId = user.id;
    clients.add(socket);
    socket.authExpiry = setTimeout(() => socket.close(1008, 'Authentication expired'), Math.max(0, user.expiresAt - Date.now()));
    socket.send(JSON.stringify({ type: 'connected' }));
    socket.on('message', async (raw) => {
      try {
        const message = JSON.parse(raw.toString());
        if (message.type === 'subscribe') {
          socket.subscribedSensorId = typeof message.sensorId === 'string' ? message.sensorId : '*';
          socket.send(JSON.stringify({ type: 'subscribed', sensorId: socket.subscribedSensorId }));
          return;
        }
        if (message.type !== 'telemetry') throw new Error('Expected telemetry or subscribe message');
        const row = await ingestPoint(user.id, message.data);
        socket.send(JSON.stringify({ type: 'accepted', sensorId: row.meta.sensorId }));
      } catch (error) { socket.send(JSON.stringify({ type: 'error', message: error.message })); }
    });
    socket.on('close', () => { clearTimeout(socket.authExpiry); clients.delete(socket); });
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  });
  const savedRules = await getDb().collection('rules').find({ enabled: true }).toArray();
  await Promise.all(savedRules.map(installRule));
  return { server, close: async () => { compiledRules.forEach((pipeline) => pipeline.close()); compiledRules.clear(); telemetryEvents.complete(); for (const socket of clients) socket.close(); await new Promise((resolve) => wss.close(resolve)); await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); await closeDatabase(); } };
}
