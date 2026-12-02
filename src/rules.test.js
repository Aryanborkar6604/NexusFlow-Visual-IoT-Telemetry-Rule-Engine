import test from 'node:test';
import assert from 'node:assert/strict';
import { Subject } from 'rxjs';
import { compileRuleGraph, RuleValidationError, validateRuleGraph } from './rules.js';

const baseGraph = (alertData = {}) => ({
  nodes: [
    { id: 'sensor', type: 'sensor', data: { sensorId: 'sensor-1', field: 'temperature' } },
    { id: 'condition', type: 'condition', data: { field: 'temperature', operator: 'gt', value: 80 } },
    { id: 'alert', type: 'alert', data: { phone: '+15550000000', ...alertData } },
  ],
  edges: [
    { id: 'sensor-condition', source: 'sensor', target: 'condition' },
    { id: 'condition-alert', source: 'condition', target: 'alert', sourceHandle: 'true' },
  ],
});

const frame = (ownerId, sensorId, temperature) => ({
  ownerId,
  telemetry: {
    timestamp: new Date(),
    meta: { ownerId, sensorId },
    measurements: { temperature },
  },
});

test('validates alert cooldown bounds', () => {
  assert.doesNotThrow(() => validateRuleGraph(baseGraph({ cooldownSeconds: 86400 })));
  assert.throws(() => validateRuleGraph(baseGraph({ cooldownSeconds: -1 })), RuleValidationError);
  assert.throws(() => validateRuleGraph(baseGraph({ cooldownSeconds: 86401 })), RuleValidationError);
});

test('routes only matching owner, sensor, and true condition telemetry', () => {
  const events = new Subject();
  const alerts = [];
  const pipeline = compileRuleGraph(baseGraph(), {
    ownerId: 'account-a', telemetry$: events, onAlert: (alert) => alerts.push(alert),
  });

  events.next(frame('account-b', 'sensor-1', 99));
  events.next(frame('account-a', 'other-sensor', 99));
  events.next(frame('account-a', 'sensor-1', 80));
  events.next(frame('account-a', 'sensor-1', 81));

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].telemetry.measurements.temperature, 81);
  pipeline.close();
  events.complete();
});

test('seeds moving average and applies alert cooldown', () => {
  const events = new Subject();
  const alerts = [];
  const graph = {
    nodes: [
      { id: 'sensor', type: 'sensor', data: { sensorId: 'sensor-1', field: 'temperature' } },
      { id: 'average', type: 'movingAverage', data: { field: 'temperature', window: 2 } },
      { id: 'alert', type: 'alert', data: { phone: '+15550000000', cooldownSeconds: 30 } },
    ],
    edges: [
      { id: 'sensor-average', source: 'sensor', target: 'average' },
      { id: 'average-alert', source: 'average', target: 'alert' },
    ],
  };
  const pipeline = compileRuleGraph(graph, {
    ownerId: 'account-a', telemetry$: events, initialHistory: { average: [70] },
    onAlert: (alert) => alerts.push(alert),
  });

  events.next(frame('account-a', 'sensor-1', 90));
  events.next(frame('account-a', 'sensor-1', 100));

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].measurements.temperature, 80);
  pipeline.close();
  events.complete();
});
