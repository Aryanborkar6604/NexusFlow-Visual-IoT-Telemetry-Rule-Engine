
import { Router } from 'express';

import {
  createDevice,
  getDevices,
  getDeviceById,
  updateDevice,
  deleteDevice,
} from '../controllers/deviceController.js';

import {
  authenticate,
  requireRole,
} from '../middleware/authMiddleware.js';

const router = Router();

// All device routes require authentication
router.use(authenticate);

// View devices: Admin, Manager, Viewer
router.get('/', getDevices);
router.get('/:deviceId', getDeviceById);

// Manage devices: Admin and Manager only
router.post(
  '/',
  requireRole(['admin', 'manager']),
  createDevice
);

router.put(
  '/:deviceId',
  requireRole(['admin', 'manager']),
  updateDevice
);

router.delete(
  '/:deviceId',
  requireRole(['admin', 'manager']),
  deleteDevice
);

export default router;
