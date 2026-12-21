
import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema(
  {
    // Unique IoT device identifier
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },

    // Device display name
    name: {
      type: String,
      required: [true, 'Device name is required'],
      trim: true,
      maxlength: 100,
    },

    // Type of IoT device
    deviceType: {
      type: String,
      required: [true, 'Device type is required'],
      trim: true,
      maxlength: 100,
    },

    // Factory associated with the device
    factoryId: {
      type: String,
      required: true,
      default: 'FACTORY_01',
      trim: true,
      maxlength: 50,
    },

    // Device installation location
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 150,
    },

    // Optional device description
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },

    // Maximum allowed temperature in Celsius
    temperatureThreshold: {
      type: Number,
      default: 80,
      min: 0,
    },

    // Maximum allowed pressure in bar
    pressureThreshold: {
      type: Number,
      default: 120,
      min: 0,
    },

    // Maximum allowed humidity in percentage
    humidityThreshold: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
    },

    // Device operational status
    status: {
      type: String,
      enum: ['online', 'offline', 'maintenance'],
      default: 'offline',
    },

    // Last telemetry received from device
    lastSeen: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Factory-wise device listing
deviceSchema.index({
  factoryId: 1,
  createdAt: -1,
});

// Device status filtering
deviceSchema.index({
  factoryId: 1,
  status: 1,
});

// Export Device model
export const Device = mongoose.model('Device', deviceSchema);
