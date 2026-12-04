
import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    // Device that generated the alert
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      trim: true,
      maxlength: 50,
    },

    // Factory associated with the alert
    factoryId: {
      type: String,
      required: [true, 'Factory ID is required'],
      default: 'FACTORY_01',
      trim: true,
      maxlength: 50,
    },

    // Workflow responsible for generating the alert
    workflowId: {
      type: String,
      required: [true, 'Workflow ID is required'],
      trim: true,
      maxlength: 100,
    },

    workflowName: {
      type: String,
      default: 'Workflow',
      trim: true,
      maxlength: 150,
    },

    // Node that triggered the alert
    triggeredNodeId: {
      type: String,
      required: [true, 'Triggered node ID is required'],
      trim: true,
      maxlength: 100,
    },

    // Sensor value when the alert was triggered
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Alert trigger value is required'],

      validate: {
        validator: (value) => {
          if (typeof value === 'number') {
            return Number.isFinite(value);
          }

          return (
            typeof value === 'string' &&
            value.trim().length > 0
          );
        },
        message: 'Alert value must be a finite number or non-empty string',
      },
    },

    // Alert description
    message: {
      type: String,
      required: [true, 'Alert message is required'],
      trim: true,
      maxlength: 500,
    },

    // Current alert status
    status: {
      type: String,
      enum: {
        values: ['fired', 'acknowledged', 'resolved'],
        message: 'Invalid alert status',
      },
      default: 'fired',
    },

    // Alert recipient
    recipient: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Index for factory-wise alert history
alertSchema.index({
  factoryId: 1,
  createdAt: -1,
});

// Index for device-wise alert history
alertSchema.index({
  deviceId: 1,
  createdAt: -1,
});

// Index for workflow-wise alert history
alertSchema.index({
  workflowId: 1,
  createdAt: -1,
});

// Export Alert model
export const Alert = mongoose.model('Alert', alertSchema);
