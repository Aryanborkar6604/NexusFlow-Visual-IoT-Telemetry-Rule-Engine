
import mongoose from 'mongoose';

// Metadata schema for identifying the source device
const metadataSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      trim: true,
      index: true,
    },

    factoryId: {
      type: String,
      required: [true, 'Factory ID is required'],
      default: 'FACTORY_01',
      trim: true,
      index: true,
    },
  },
  {
    _id: false,
  }
);

// Telemetry schema
const telemetrySchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
      index: true,
    },

    metadata: {
      type: metadataSchema,
      required: true,
    },

    temperature: {
      type: Number,
      validate: {
        validator: (value) =>
          value === undefined || Number.isFinite(value),
        message: 'Temperature must be a finite number',
      },
    },

    pressure: {
      type: Number,
      validate: {
        validator: (value) =>
          value === undefined || Number.isFinite(value),
        message: 'Pressure must be a finite number',
      },
    },

    humidity: {
      type: Number,
      validate: {
        validator: (value) =>
          value === undefined || Number.isFinite(value),
        message: 'Humidity must be a finite number',
      },
    },
  },
  {
    timeseries: {
      timeField: 'timestamp',
      metaField: 'metadata',
      granularity: 'seconds',
    },

    timestamps: false,
    versionKey: false,
  }
);

// Ensure at least one sensor measurement exists
telemetrySchema.pre('validate', function () {
  const hasMeasurement = [
    this.temperature,
    this.pressure,
    this.humidity,
  ].some(
    (value) => value !== undefined && value !== null
  );

  if (!hasMeasurement) {
    this.invalidate(
      'temperature',
      'At least one sensor measurement is required'
    );
  }
});

// Export Telemetry model
export const Telemetry = mongoose.model(
  'Telemetry',
  telemetrySchema
);
