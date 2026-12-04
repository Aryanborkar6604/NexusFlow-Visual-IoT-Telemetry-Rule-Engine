
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please enter a valid email address',
      ],
    },

    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },

    role: {
      type: String,
      enum: ['admin', 'manager', 'viewer'],
      default: 'manager',
    },

    factoryId: {
      type: String,
      default: 'FACTORY_01',
      required: true,
      trim: true,
    },

    name: {
      type: String,
      default: 'Operator',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model('User', userSchema);
