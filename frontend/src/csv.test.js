import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTelemetryCsv } from './csv.js';

test('exports timestamped measurements as properly quoted CSV', () => {
  const csv = buildTelemetryCsv([
    { timestamp: '2026-12-05T10:00:00.000Z', meta: { sensorId: 'turbine,"north"' }, measurements: { temperature: 72.4 } },
  ], 'temperature');

  assert.equal(csv, '"timestamp","sensorId","measurement","value"\r\n"2026-12-05T10:00:00.000Z","turbine,""north""","temperature","72.4"\r\n');
});

test('ignores points that do not contain a finite numeric field', () => {
  const csv = buildTelemetryCsv([
    { timestamp: new Date(), meta: { sensorId: 'sensor-a' }, measurements: { temperature: 22 } },
    { timestamp: new Date(), meta: { sensorId: 'sensor-b' }, measurements: { temperature: Number.NaN } },
    { timestamp: new Date(), meta: { sensorId: 'sensor-c' }, measurements: { pressure: 100 } },
  ], 'temperature');

  assert.equal(csv.split('\r\n').filter(Boolean).length, 2);
  assert.match(csv, /sensor-a/);
  assert.doesNotMatch(csv, /sensor-b|sensor-c/);
});

test('keeps spreadsheet formula-like text cells inert', () => {
  const csv = buildTelemetryCsv([
    { timestamp: '2026-12-05T10:00:00.000Z', meta: { sensorId: ' =HYPERLINK("https://example.com")' }, measurements: { temperature: -4.5 } },
  ], 'temperature');

  assert.match(csv, /"' =HYPERLINK\(""https:\/\/example\.com""\)"/);
  assert.match(csv, /"-4\.5"/);
});
