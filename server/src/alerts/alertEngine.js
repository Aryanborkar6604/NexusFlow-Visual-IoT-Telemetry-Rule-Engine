
import { Alert } from '../models/Alert.js';
import { isDbConnected } from '../config/db.js';
import { sendMockSms } from './providers/mockSmsProvider.js';

// In-memory alert history
const inMemoryAlerts = [];

// Track conditions that have already triggered an alert
const activeConditions = new Set();

const MAX_ALERTS = 200;

export class AlertEngine {
  constructor(socketServer = null) {
    this.socketServer = socketServer;
  }

  setSocketServer(socketServer) {
    this.socketServer = socketServer;
  }

  // Create a unique key for each workflow condition
  getConditionKey({ workflowId, nodeId, deviceId, factoryId }) {
    return `${factoryId}:${workflowId}:${nodeId}:${deviceId}`;
  }

  // Reset alert state when a condition becomes false
  resetCondition({
    workflowId,
    nodeId,
    deviceId,
    factoryId = 'FACTORY_01',
  }) {
    const key = this.getConditionKey({
      workflowId,
      nodeId,
      deviceId,
      factoryId,
    });

    activeConditions.delete(key);
  }

  async triggerAlert({
    workflowId,
    workflowName = 'Workflow',
    nodeId,
    deviceId = 'DEVICE_001',
    factoryId = 'FACTORY_01',
    recipient,
    message = 'Alert triggered. Current value: {{value}}',
    value,
  }) {
    // Validate required information
    if (!workflowId || !nodeId || !deviceId) {
      console.warn(
        '[AlertEngine] Missing workflowId, nodeId or deviceId.'
      );
      return null;
    }

    const conditionKey = this.getConditionKey({
      workflowId,
      nodeId,
      deviceId,
      factoryId,
    });

    // Prevent repeated alerts while condition stays active
    if (activeConditions.has(conditionKey)) {
      return null;
    }

    // Mark condition as active immediately
    activeConditions.add(conditionKey);

    // Format alert message
    const formattedMessage = String(message).replace(
      /{{value}}/g,
      String(value ?? 'N/A')
    );

    const alertRecord = {
      id: `alt_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 8)}`,

      workflowId,
      workflowName,
      triggeredNodeId: nodeId,
      deviceId,
      factoryId,
      recipient: recipient || '+15550001',
      message: formattedMessage,
      value: value ?? null,
      status: 'fired',
      createdAt: new Date().toISOString(),
    };

    // 1. Send mock SMS notification
    try {
      await sendMockSms({
        recipient: alertRecord.recipient,
        message: alertRecord.message,
        value: alertRecord.value,
      });
    } catch (error) {
      console.error(
        '[AlertEngine] SMS dispatch failed:',
        error.message
      );
    }

    // 2. Save alert in memory
    inMemoryAlerts.unshift(alertRecord);

    if (inMemoryAlerts.length > MAX_ALERTS) {
      inMemoryAlerts.pop();
    }

    // 3. Broadcast alert through Socket.IO
    if (this.socketServer) {
      try {
        this.socketServer.emitToFactory(
          factoryId,
          'alert:new',
          alertRecord
        );

        this.socketServer.emitToWorkflow(
          workflowId,
          'alert:new',
          alertRecord
        );
      } catch (error) {
        console.error(
          '[AlertEngine] Socket broadcast failed:',
          error.message
        );
      }
    }

    // 4. Save alert in MongoDB when connected
    if (isDbConnected()) {
      try {
        await Alert.create(alertRecord);
      } catch (error) {
        console.error(
          '[AlertEngine] MongoDB persist failed:',
          error.message
        );
      }
    }

    return alertRecord;
  }

  // Get recent alerts
  getRecentAlerts(limit = 50) {
    const parsedLimit = Number.parseInt(limit, 10);

    const safeLimit = Number.isFinite(parsedLimit)
      ? Math.max(0, Math.min(parsedLimit, MAX_ALERTS))
      : 50;

    return inMemoryAlerts.slice(0, safeLimit);
  }
}

export const alertEngine = new AlertEngine();
