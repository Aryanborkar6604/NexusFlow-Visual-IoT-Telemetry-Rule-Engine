
import { compileWorkflow } from './streamCompiler.js';
import { getOrCreateDeviceStream } from '../ingestion/ingestionService.js';
import { alertEngine } from '../alerts/alertEngine.js';

class PipelineManager {
  constructor() {
    this.activeSubscriptions = new Map();
    this.workflowContexts = new Map();
    this.socketServer = null;
  }

  // Set Socket.IO server
  setSocketServer(socketServer) {
    this.socketServer = socketServer;
    alertEngine.setSocketServer(socketServer);
  }

  // Reset alert state for a workflow
  resetWorkflowAlert(workflowId) {
    const details = this.workflowContexts.get(workflowId);

    if (!details) return;

    alertEngine.resetCondition({
      workflowId,
      nodeId: details.smsNodeId,
      deviceId: details.deviceId,
      factoryId: details.factoryId,
    });
  }

  // Start a workflow
  startWorkflow(workflow) {
    if (!workflow || typeof workflow !== 'object') {
      throw new Error('A valid workflow is required.');
    }

    const wfId = workflow.id || workflow.workflowId;

    if (!wfId) {
      throw new Error('Workflow ID is missing.');
    }

    const nodes = Array.isArray(workflow.nodes)
      ? workflow.nodes
      : [];

    // Find and validate sensor node
    const sensorNodes = nodes.filter(
      (node) => node.type === 'sensor'
    );

    if (sensorNodes.length !== 1) {
      throw new Error(
        'A workflow must contain exactly one sensor node.'
      );
    }

    const sensorNode = sensorNodes[0];
    const deviceId = sensorNode.data?.deviceId;

    if (!deviceId) {
      throw new Error(
        `Sensor node in workflow "${wfId}" requires a deviceId.`
      );
    }

    // Find SMS node
    const smsNodes = nodes.filter(
      (node) => node.type === 'sms'
    );

    if (smsNodes.length !== 1) {
      throw new Error(
        'A workflow must contain exactly one SMS node.'
      );
    }

    const smsNode = smsNodes[0];
    const factoryId = workflow.factoryId || 'FACTORY_01';

    // Stop previous workflow instance
    this.stopWorkflow(wfId);

    try {
      // Get sensor data stream
      const device$ = getOrCreateDeviceStream(deviceId);

      // Store workflow details for alert reset
      this.workflowContexts.set(wfId, {
        smsNodeId: smsNode.id,
        deviceId,
        factoryId,
      });

      // Reset any previous alert state before starting
      this.resetWorkflowAlert(wfId);

      // Context passed to compiler and node operators
      const context = {
        // Dispatch alert from SMS node
        dispatchAlert: ({
          nodeId,
          recipient,
          message,
          value,
        } = {}) => {
          return alertEngine.triggerAlert({
            workflowId: wfId,
            workflowName: workflow.name || 'Workflow',
            nodeId: nodeId || smsNode.id,
            deviceId,
            factoryId,
            recipient,
            message: message || 'Workflow alert triggered',
            value: value ?? 'N/A',
          });
        },

        // Reset alert when condition becomes false
        resetAlertCondition: () => {
          alertEngine.resetCondition({
            workflowId: wfId,
            nodeId: smsNode.id,
            deviceId,
            factoryId,
          });
        },

        // Send node execution status
        emitNodeStatus: (statusPayload) => {
          if (!this.socketServer) return;

          this.socketServer.emitToWorkflow(
            wfId,
            'workflow:nodeStatus',
            statusPayload
          );

          this.socketServer.emitToFactory(
            factoryId,
            'workflow:nodeStatus',
            statusPayload
          );
        },
      };

      // Compile workflow
      const pipelineFunction = compileWorkflow(
        workflow,
        context
      );

      if (typeof pipelineFunction !== 'function') {
        throw new Error(
          'Workflow compiler did not return a valid function.'
        );
      }

      // Create Observable pipeline
      const compiledObservable$ = pipelineFunction(device$);

      if (
        !compiledObservable$ ||
        typeof compiledObservable$.subscribe !== 'function'
      ) {
        throw new Error(
          'Workflow compiler did not return a valid Observable.'
        );
      }

      // Subscribe to workflow pipeline
      const subscription = compiledObservable$.subscribe({
        next: () => {
          // Workflow output received
        },

        error: (error) => {
          console.error(
            `[PipelineManager] Workflow "${wfId}" failed:`,
            error.message
          );

          this.activeSubscriptions.delete(wfId);
          this.resetWorkflowAlert(wfId);
          this.workflowContexts.delete(wfId);
        },

        complete: () => {
          console.log(
            `[PipelineManager] Workflow "${wfId}" completed.`
          );

          this.activeSubscriptions.delete(wfId);
          this.resetWorkflowAlert(wfId);
          this.workflowContexts.delete(wfId);
        },
      });

      // Store active subscription
      if (!subscription.closed) {
        this.activeSubscriptions.set(wfId, subscription);
      }

      console.log(
        `[PipelineManager] Started workflow "${wfId}" on device "${deviceId}".`
      );

      return true;
    } catch (error) {
      this.resetWorkflowAlert(wfId);
      this.workflowContexts.delete(wfId);

      console.error(
        `[PipelineManager] Could not start workflow "${wfId}":`,
        error.message
      );

      throw error;
    }
  }

  // Stop a running workflow
  stopWorkflow(workflowId) {
    const subscription =
      this.activeSubscriptions.get(workflowId);

    if (subscription) {
      subscription.unsubscribe();
      this.activeSubscriptions.delete(workflowId);

      console.log(
        `[PipelineManager] Stopped workflow "${workflowId}".`
      );
    }

    // Reset alert state even if subscription is already closed
    this.resetWorkflowAlert(workflowId);
    this.workflowContexts.delete(workflowId);

    return Boolean(subscription);
  }

  // Check whether workflow is active
  isWorkflowActive(workflowId) {
    return this.activeSubscriptions.has(workflowId);
  }

  // Get all active workflow IDs
  getActiveWorkflowIds() {
    return Array.from(this.activeSubscriptions.keys());
  }
}

export const pipelineManager = new PipelineManager();
