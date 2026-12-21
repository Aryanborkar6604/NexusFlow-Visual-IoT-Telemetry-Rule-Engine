
import { Device } from '../models/Device.js';

// Device threshold validation rules
const thresholdRules = {
  temperatureThreshold: { min: 0 },
  pressureThreshold: { min: 0 },
  humidityThreshold: { min: 0, max: 100 },
};

// CREATE DEVICE
export async function createDevice(req, res) {
  try {
    const {
      deviceId,
      name,
      deviceType,
      location,
      description,
      temperatureThreshold,
      pressureThreshold,
      humidityThreshold,
    } = req.body;

    if (
      typeof deviceId !== 'string' ||
      typeof name !== 'string' ||
      typeof deviceType !== 'string' ||
      !deviceId.trim() ||
      !name.trim() ||
      !deviceType.trim()
    ) {
      return res.status(400).json({
        message: 'Device ID, name, and device type are required.',
      });
    }

    // Validate optional threshold values
    const thresholds = {
      temperatureThreshold,
      pressureThreshold,
      humidityThreshold,
    };

    for (const [field, value] of Object.entries(thresholds)) {
      if (value === undefined) continue;

      const rule = thresholdRules[field];

      if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < rule.min ||
        (rule.max !== undefined && value > rule.max)
      ) {
        return res.status(400).json({
          message:
            rule.max !== undefined
              ? `${field} must be a number between ${rule.min} and ${rule.max}.`
              : `${field} must be a number greater than or equal to ${rule.min}.`,
        });
      }
    }

    const normalizedDeviceId = deviceId.trim().toUpperCase();

    const existingDevice = await Device.findOne({
      deviceId: normalizedDeviceId,
      factoryId: req.user.factoryId,
    });

    if (existingDevice) {
      return res.status(409).json({
        message: 'Device ID already exists in this factory.',
      });
    }

    const device = await Device.create({
      deviceId: normalizedDeviceId,
      name: name.trim(),
      deviceType: deviceType.trim(),
      location: location || '',
      description: description || '',
      factoryId: req.user.factoryId,
      status: 'offline',

      // Device-specific alert thresholds
      temperatureThreshold,
      pressureThreshold,
      humidityThreshold,
    });

    return res.status(201).json({
      message: 'Device created successfully.',
      device,
    });
  } catch (error) {
    console.error('Create device error:', error.message);

    return res.status(500).json({
      message: 'Failed to create device.',
    });
  }
}

// GET ALL DEVICES
export async function getDevices(req, res) {
  try {
    const devices = await Device.find({
      factoryId: req.user.factoryId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      count: devices.length,
      devices,
    });
  } catch (error) {
    console.error('Get devices error:', error.message);

    return res.status(500).json({
      message: 'Failed to retrieve devices.',
    });
  }
}

// GET DEVICE BY ID
export async function getDeviceById(req, res) {
  try {
    const device = await Device.findOne({
      deviceId: req.params.deviceId.trim().toUpperCase(),
      factoryId: req.user.factoryId,
    });

    if (!device) {
      return res.status(404).json({
        message: 'Device not found.',
      });
    }

    return res.status(200).json({ device });
  } catch (error) {
    console.error('Get device error:', error.message);

    return res.status(500).json({
      message: 'Failed to retrieve device.',
    });
  }
}

// UPDATE DEVICE DETAILS AND THRESHOLDS
export async function updateDevice(req, res) {
  try {
    const allowedStringFields = [
      'name',
      'deviceType',
      'location',
      'description',
    ];

    const allowedThresholdFields = [
      'temperatureThreshold',
      'pressureThreshold',
      'humidityThreshold',
    ];

    const updates = {};

    // Validate and collect string fields
    for (const field of allowedStringFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== 'string') {
          return res.status(400).json({
            message: `${field} must be a string.`,
          });
        }

        updates[field] = req.body[field].trim();
      }
    }

    // Validate and collect threshold fields
    for (const field of allowedThresholdFields) {
      if (req.body[field] !== undefined) {
        const value = req.body[field];
        const rule = thresholdRules[field];

        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < rule.min ||
          (rule.max !== undefined && value > rule.max)
        ) {
          return res.status(400).json({
            message:
              rule.max !== undefined
                ? `${field} must be a number between ${rule.min} and ${rule.max}.`
                : `${field} must be a number greater than or equal to ${rule.min}.`,
          });
        }

        updates[field] = value;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid device fields provided for update.',
      });
    }

    const device = await Device.findOneAndUpdate(
      {
        deviceId: req.params.deviceId.trim().toUpperCase(),
        factoryId: req.user.factoryId,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!device) {
      return res.status(404).json({
        message: 'Device not found.',
      });
    }

    return res.status(200).json({
      message: 'Device updated successfully.',
      device,
    });
  } catch (error) {
    console.error('Update device error:', error.message);

    return res.status(500).json({
      message: 'Failed to update device.',
    });
  }
}

// DELETE DEVICE
export async function deleteDevice(req, res) {
  try {
    const device = await Device.findOneAndDelete({
      deviceId: req.params.deviceId.trim().toUpperCase(),
      factoryId: req.user.factoryId,
    });

    if (!device) {
      return res.status(404).json({
        message: 'Device not found.',
      });
    }

    return res.status(200).json({
      message: 'Device deleted successfully.',
    });
  } catch (error) {
    console.error('Delete device error:', error.message);

    return res.status(500).json({
      message: 'Failed to delete device.',
    });
  }
}

// UPDATE DEVICE STATUS WHEN TELEMETRY ARRIVES
export async function updateDeviceReading(deviceId, factoryId) {
  try {
    let normalizedDeviceId = null;
    let normalizedFactoryId = factoryId;

    // Support string IDs and metadata objects
    if (typeof deviceId === 'string') {
      normalizedDeviceId = deviceId.trim().toUpperCase();
    } else if (deviceId && typeof deviceId === 'object') {
      const rawDeviceId =
        deviceId.deviceId ??
        deviceId.metadata?.deviceId;

      if (rawDeviceId !== undefined && rawDeviceId !== null) {
        normalizedDeviceId = String(rawDeviceId)
          .trim()
          .toUpperCase();
      }

      normalizedFactoryId =
        normalizedFactoryId ||
        deviceId.factoryId ||
        deviceId.metadata?.factoryId;
    }

    if (!normalizedDeviceId) {
      console.warn('Telemetry received without a valid device ID.');
      return null;
    }

    const device = await Device.findOneAndUpdate(
      {
        deviceId: normalizedDeviceId,
        factoryId: normalizedFactoryId || 'FACTORY_01',
      },
      {
        $set: {
          status: 'online',
          lastSeen: new Date(),
        },
      },
      {
        new: true,
      }
    );

    return device;
  } catch (error) {
    console.error(
      'Update device reading error:',
      error.message
    );

    return null;
  }
}
