
import mongoose from 'mongoose';

// Workflow database schema
const workflowSchema = new mongoose.Schema(
  {
    // Unique workflow identifier
    workflowId: {
      type: String,
      required: [true, 'Workflow ID is required'],
      unique: true,
      trim: true,
      maxlength: 100,
    },

    // Workflow name
    name: {
      type: String,
      required: [true, 'Workflow name is required'],
      trim: true,
      maxlength: 150,
    },

    // Workflow execution status
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive', 'draft'],
        message: 'Invalid workflow status',
      },
      default: 'inactive',
    },

    // Factory associated with the workflow
    factoryId: {
      type: String,
      required: [true, 'Factory ID is required'],
      default: 'FACTORY_01',
      trim: true,
      maxlength: 50,
    },

    // Workflow nodes from the visual builder
    nodes: {
      type: [mongoose.Schema.Types.Mixed],
      required: true,
      default: [],
      validate: {
        validator: (nodes) =>
          Array.isArray(nodes) &&
          nodes.length > 0 &&
          nodes.length <= 100,
        message: 'Workflow must contain between 1 and 100 nodes',
      },
    },

    // Connections between workflow nodes
    edges: {
      type: [mongoose.Schema.Types.Mixed],
      required: true,
      default: [],
      validate: {
        validator: (edges) =>
          Array.isArray(edges) && edges.length <= 200,
        message: 'Workflow cannot contain more than 200 edges',
      },
    },

    // Optional workflow description
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Improve factory-wise workflow listing
workflowSchema.index({
  factoryId: 1,
  status: 1,
  updatedAt: -1,
});

// Export Workflow model
export const Workflow = mongoose.model(
  'Workflow',
  workflowSchema
);
