import { createHash, randomBytes } from 'node:crypto';

export function createDeviceKey() {
  return `nxf_${randomBytes(32).toString('base64url')}`;
}

export function hashDeviceKey(key) {
  return createHash('sha256').update(String(key)).digest('hex');
}
