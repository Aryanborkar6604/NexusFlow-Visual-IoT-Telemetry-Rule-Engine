
import { Alert } from '../models/Alert.js';
import { isDbConnected } from '../config/db.js';
import { sendMockSms } from './providers/mockSmsProvider.js';

// In-memory alert history
const inMemoryAlerts = [];

// Track conditions that have already triggered alerts
const activeConditions = new Set();

const MAX_ALERTS = 200;
const DEFAULT_FACTORY_ID = 'FACTORY_01';
const DEFAULT_RECIPIENT = '+15550001';

/**
 * Generate a unique key for each workflow condition.
 */
function createConditionKey({
  workflowId,
  nodeId,
  deviceId,
  factoryId,
}) {
  return `${factoryId}:${workflowId}:${nodeId}:${deviceId}`;
}

/**
 * Validate alert values against the Alert model.
 */
function normalizeAlertValue(value) {
  if (value === undefined || value === null) {
    return 'N/A';
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Alert value must be a finite number');
    }

    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  throw new Error('Invalid alert value');
}

export class AlertEngine {
  constructor(socketServer = null) {
    this.socketServer = socketServer;
  }

  /**
   * Set Socket.IO server.
   */
  setSocketServer(socketServer) {
    this.socketServer = socketServer;
  }

  /**
   * Get condition tracking key.
   */
  getConditionKey({
    workflowId,
    nodeId,
    deviceId,
    factoryId = DEFAULT_FACTORY_ID,
  }) {
    return createConditionKey({
      workflowId,
      nodeId,
      deviceId,
      factoryId,
    });
  }

  /**
   * Reset alert state when a condition becomes false.
   */
  resetCondition({
    workflowId,
    nodeId,
    deviceId,
    factoryId = DEFAULT_FACTORY_ID,
  }) {
    if (!workflowId || !nodeId || !deviceId) {
      return;
    }

    const key = this.getConditionKey({
      workflowId,
      nodeId,
      deviceId,
      factoryId,
    });

    activeConditions.delete(key);
  }

  /**
   * Trigger an alert when a workflow condition is satisfied.
   */
  async triggerAlert({
    workflowId,
    workflowName = 'Workflow',
    nodeId,
    deviceId,
    factoryId = DEFAULT_FACTORY_ID,
    recipient = DEFAULT_RECIPIENT,
    message = 'Alert triggered. Current value: {{value}}',
    value,
  } = {}) {
    // Validate required identifiers
    if (
      typeof workflowId !== 'string' ||
      !workflowId.trim() ||
      typeof nodeId !== 'string' ||
      !nodeId.trim() ||
      typeof deviceId !== 'string' ||
      !deviceId.trim() ||
      typeof factoryId !== 'string' ||
      !factoryId.trim()
    ) {
      console.warn(
        '[AlertEngine] Invalid or missing alert identifiers.'
      );

      return null;
    }

    try {
      // Normalize alert value
      const alertValue = normalizeAlertValue(value);

      // Generate unique condition key
      const conditionKey = this.getConditionKey({
        workflowId,
        nodeId,
        deviceId,
        factoryId,
      });

      // Prevent duplicate alerts while condition remains active
      if (activeConditions.has(conditionKey)) {
        return null;
      }

      // Mark condition as active immediately
      activeConditions.add(conditionKey);

      // Format alert message
      const formattedMessage = String(message)
        .replace(/{{value}}/g, String(alertValue))
        .slice(0, 500);

      const alertRecord = {
        id: `alt_${Date.now()}_${Math.random()
          .toString(36)
          .substring(2, 8)}`,

        workflowId: workflowId.trim(),
        workflowName: String(workflowName).trim() || 'Workflow',
        triggeredNodeId: nodeId.trim(),
        deviceId: deviceId.trim(),
        factoryId: factoryId.trim(),
        recipient: String(recipient || DEFAULT_RECIPIENT).trim(),
        message: formattedMessage,
        value: alertValue,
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
          '[AlertEngine] Mock SMS dispatch failed:',
          error.message
        );
      }

      // 2. Store alert in memory
      inMemoryAlerts.unshift(alertRecord);

      if (inMemoryAlerts.length > MAX_ALERTS) {
        inMemoryAlerts.length = MAX_ALERTS;
      }

      // 3. Broadcast alert through Socket.IO
      if (this.socketServer) {
        try {
          this.socketServer.emitToFactory(
            alertRecord.factoryId,
            'alert:new',
            alertRecord
          );

          this.socketServer.emitToWorkflow(
            alertRecord.workflowId,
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

      // 4. Persist alert in MongoDB
      if (isDbConnected()) {
        try {
          await Alert.create({
            workflowId: alertRecord.workflowId,
            workflowName: alertRecord.workflowName,
            triggeredNodeId: alertRecord.triggeredNodeId,
            deviceId: alertRecord.deviceId,
            factoryId: alertRecord.factoryId,
            recipient: alertRecord.recipient,
            message: alertRecord.message,
            value: alertRecord.value,
            status: alertRecord.status,
          });
        } catch (error) {
          console.error(
            '[AlertEngine] MongoDB persistence failed:',
            error.message
          );
        }
      }

      console.log(
        `[AlertEngine] Alert generated for ${alertRecord.deviceId}: ${alertRecord.value}`
      );

      return alertRecord;
    } catch (error) {
      console.error(
        '[AlertEngine] Alert generation failed:',
        error.message
      );

      return null;
    }
  }

  /**
   * Get recent in-memory alerts.
   */
  getRecentAlerts(limit = 50) {
    const parsedLimit = Number(limit);

    const safeLimit =
      Number.isInteger(parsedLimit) && parsedLimit >= 0
        ? Math.min(parsedLimit, MAX_ALERTS)
        : 50;

    return inMemoryAlerts.slice(0, safeLimit);
  }
}

export const alertEngine = new AlertEngine();
