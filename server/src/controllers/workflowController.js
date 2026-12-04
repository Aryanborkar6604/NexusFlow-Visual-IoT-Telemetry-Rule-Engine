
import { Workflow } from '../models/Workflow.js';
import { isDbConnected } from '../config/db.js';
import { validateWorkflowGraph } from '../compiler/dagValidator.js';
import { pipelineManager } from '../compiler/pipelineManager.js';

// In-memory fallback workflows cache
const inMemoryWorkflows = new Map([
  [
    'wf_turbine_01',
    {
      id: 'wf_turbine_01',
      workflowId: 'wf_turbine_01',
      name: 'Turbine Temperature Monitoring',
      status: 'inactive',
      factoryId: 'FACTORY_01',
      nodes: [
        {
          id: 'sensor1',
          type: 'sensor',
          position: { x: 50, y: 150 },
          data: { deviceId: 'TURBINE_001', field: 'temperature' },
        },
        {
          id: 'filter1',
          type: 'movingAverage',
          position: { x: 300, y: 150 },
          data: { windowSize: 5 },
        },
        {
          id: 'condition1',
          type: 'condition',
          position: { x: 550, y: 150 },
          data: { operator: '>', value: 80 },
        },
        {
          id: 'alert1',
          type: 'sms',
          position: { x: 800, y: 150 },
          data: {
            recipient: '+15550199',
            message: 'High temperature alert: {{value}}°C on Turbine 001',
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'sensor1', target: 'filter1' },
        { id: 'e2', source: 'filter1', target: 'condition1' },
        { id: 'e3', source: 'condition1', target: 'alert1' },
      ],
    },
  ],
]);

// Get all workflows for the user's factory
export async function getWorkflows(req, res) {
  const factoryId = req.user?.factoryId || 'FACTORY_01';

  try {
    if (!isDbConnected()) {
      const list = Array.from(inMemoryWorkflows.values())
        .filter((w) => w.factoryId === factoryId)
        .map((w) => ({
          ...w,
          isRunning: pipelineManager.isWorkflowActive(w.workflowId),
        }));

      return res.json({ workflows: list });
    }

    const dbWorkflows = await Workflow.find({ factoryId });

    const list = dbWorkflows.map((w) => ({
      ...w.toObject(),
      id: w.workflowId,
      isRunning: pipelineManager.isWorkflowActive(w.workflowId),
    }));

    return res.json({ workflows: list });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Get one workflow
export async function getWorkflowById(req, res) {
  const { id } = req.params;
  const factoryId = req.user?.factoryId || 'FACTORY_01';

  try {
    let wf = null;

    if (isDbConnected()) {
      const dbWorkflow = await Workflow.findOne({
        workflowId: id,
        factoryId,
      });

      if (dbWorkflow) {
        wf = {
          ...dbWorkflow.toObject(),
          id: dbWorkflow.workflowId,
        };
      }
    } else {
      wf = inMemoryWorkflows.get(id);

      if (wf?.factoryId !== factoryId) {
        wf = null;
      }
    }

    if (!wf) {
      return res.status(404).json({ error: 'Workflow not found' });
    }

    return res.json({
      ...wf,
      isRunning: pipelineManager.isWorkflowActive(id),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Create or update a workflow
export async function saveWorkflow(req, res) {
  const workflowData = req.body;
  const workflowId =
    workflowData.id || workflowData.workflowId || `wf_${Date.now()}`;

  const factoryId = req.user?.factoryId || 'FACTORY_01';

  try {
    validateWorkflowGraph(workflowData);

    const payload = {
      ...workflowData,
      id: workflowId,
      workflowId,
      factoryId,
      status: workflowData.status || 'inactive',
    };

    // Save to MongoDB when connected
    if (isDbConnected()) {
      await Workflow.findOneAndUpdate(
        { workflowId, factoryId },
        { $set: payload },
        {
          upsert: true,
          new: true,
          runValidators: true,
        }
      );
    }

    // Update in-memory cache
    inMemoryWorkflows.set(workflowId, payload);

    // Reload an already running workflow
    if (pipelineManager.isWorkflowActive(workflowId)) {
      try {
        pipelineManager.startWorkflow(payload);
      } catch (err) {
        console.error(
          '[WorkflowController] Pipeline reload failed:',
          err.message
        );

        return res.status(400).json({
          error: 'Workflow saved, but pipeline reload failed',
          details: err.message,
        });
      }
    }

    return res.json({
      message: 'Workflow saved successfully',
      workflow: {
        ...payload,
        isRunning: pipelineManager.isWorkflowActive(workflowId),
      },
    });
  } catch (err) {
    return res.status(400).json({
      error: 'Could not save workflow',
      details: err.message,
    });
  }
}

// Start or stop a workflow
export async function toggleWorkflow(req, res) {
  const { id } = req.params;
  const factoryId = req.user?.factoryId || 'FACTORY_01';

  try {
    let wf = inMemoryWorkflows.get(id);

    if (wf?.factoryId !== factoryId) {
      wf = null;
    }

    if (!wf && isDbConnected()) {
      const dbWf = await Workflow.findOne({
        workflowId: id,
        factoryId,
      });

      if (dbWf) {
        wf = {
          ...dbWf.toObject(),
          id: dbWf.workflowId,
        };

        inMemoryWorkflows.set(id, wf);
      }
    }

    if (!wf) {
      return res.status(404).json({
        error: `Workflow "${id}" not found.`,
      });
    }

    const currentlyActive = pipelineManager.isWorkflowActive(id);
    const newStatus = currentlyActive ? 'inactive' : 'active';

    if (currentlyActive) {
      pipelineManager.stopWorkflow(id);
    } else {
      pipelineManager.startWorkflow(wf);
    }

    // Update memory
    wf.status = newStatus;
    inMemoryWorkflows.set(id, wf);

    // Update MongoDB
    if (isDbConnected()) {
      await Workflow.updateOne(
        { workflowId: id, factoryId },
        { $set: { status: newStatus } }
      );
    }

    return res.json({
      message: currentlyActive
        ? `Workflow "${wf.name}" stopped.`
        : `Workflow "${wf.name}" is now running live!`,
      isRunning: !currentlyActive,
      status: newStatus,
    });
  } catch (err) {
    return res.status(400).json({
      error: 'Workflow operation failed',
      details: err.message,
    });
  }
}

// Delete a workflow
export async function deleteWorkflow(req, res) {
  const { id } = req.params;
  const factoryId = req.user?.factoryId || 'FACTORY_01';

  try {
    let wf = inMemoryWorkflows.get(id);

    if (wf?.factoryId !== factoryId) {
      wf = null;
    }

    if (isDbConnected()) {
      const result = await Workflow.deleteOne({
        workflowId: id,
        factoryId,
      });

      if (result.deletedCount === 0 && !wf) {
        return res.status(404).json({ error: 'Workflow not found' });
      }
    } else if (!wf) {
      return res.status(404).json({ error: 'Workflow not found' });
    }

    pipelineManager.stopWorkflow(id);
    inMemoryWorkflows.delete(id);

    return res.json({
      message: `Workflow "${id}" deleted successfully.`,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
