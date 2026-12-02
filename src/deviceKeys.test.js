import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeviceKey, hashDeviceKey } from './deviceKeys.js';

test('creates high-entropy, prefixed device keys', () => {
  const first = createDeviceKey();
  const second = createDeviceKey();
  assert.match(first, /^nxf_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(first, second);
});

test('hashes keys deterministically without returning the plaintext', () => {
  const key = createDeviceKey();
  const digest = hashDeviceKey(key);
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.equal(hashDeviceKey(key), digest);
  assert.notEqual(digest, key);
  assert.notEqual(hashDeviceKey(`${key}x`), digest);
});
