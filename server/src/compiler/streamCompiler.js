
import { tap } from 'rxjs/operators';

import { nodeRegistry } from './nodeRegistry.js';
import { validateWorkflowGraph } from './dagValidator.js';

/**
 * Sort workflow nodes in dependency order.
 */
export function topologicalSort(nodes, edges) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new Error(
      'Workflow nodes and edges must be arrays.'
    );
  }

  const nodeMap = new Map();
  const adjacencyList = new Map();
  const inDegree = new Map();

  // Initialize graph
  for (const node of nodes) {
    if (
      !node ||
      typeof node.id !== 'string' ||
      !node.id.trim()
    ) {
      throw new Error(
        'Every workflow node must have a valid ID.'
      );
    }

    if (nodeMap.has(node.id)) {
      throw new Error(
        `Duplicate node ID: ${node.id}`
      );
    }

    nodeMap.set(node.id, node);
    adjacencyList.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  // Build graph connections
  for (const edge of edges) {
    if (
      !edge?.source ||
      !edge?.target ||
      !nodeMap.has(edge.source) ||
      !nodeMap.has(edge.target)
    ) {
      throw new Error(
        'Workflow contains an invalid edge.'
      );
    }

    adjacencyList.get(edge.source).push(edge.target);

    inDegree.set(
      edge.target,
      inDegree.get(edge.target) + 1
    );
  }

  // Find nodes without incoming connections
  const queue = nodes
    .filter((node) => inDegree.get(node.id) === 0)
    .map((node) => node.id);

  const sortedNodes = [];

  // Process nodes in dependency order
  while (queue.length > 0) {
    const currentId = queue.shift();

    sortedNodes.push(nodeMap.get(currentId));

    for (const nextId of adjacencyList.get(currentId)) {
      const updatedDegree =
        inDegree.get(nextId) - 1;

      inDegree.set(nextId, updatedDegree);

      if (updatedDegree === 0) {
        queue.push(nextId);
      }
    }
  }

  // Detect cycles
  if (sortedNodes.length !== nodes.length) {
    throw new Error(
      'Invalid workflow: A cycle was detected.'
    );
  }

  return sortedNodes;
}

/**
 * Compile a workflow into an RxJS pipeline.
 */
export function compileWorkflow(workflow, context = {}) {
  if (!workflow || typeof workflow !== 'object') {
    throw new Error(
      'A valid workflow object is required.'
    );
  }

  const nodes = workflow.nodes;
  const edges = workflow.edges;

  if (!Array.isArray(nodes) || nodes.length === 0) {
    throw new Error(
      'Workflow must contain at least one node.'
    );
  }

  if (!Array.isArray(edges)) {
    throw new Error(
      'Workflow edges must be an array.'
    );
  }

  const workflowId =
    workflow.id || workflow.workflowId;

  if (!workflowId) {
    throw new Error(
      'Workflow ID is missing.'
    );
  }

  // Validate workflow before compilation
  validateWorkflowGraph(workflow);

  // Sort nodes by their dependencies
  const sortedNodes = topologicalSort(
    nodes,
    edges
  );

  // Return function that accepts the source Observable
  return (rawSource$) => {
    if (
      !rawSource$ ||
      typeof rawSource$.pipe !== 'function'
    ) {
      throw new Error(
        'Invalid RxJS source Observable.'
      );
    }

    let current$ = rawSource$;

    // Build the sequential RxJS pipeline
    for (const node of sortedNodes) {
      const operatorFactory = nodeRegistry[node.type];

      if (typeof operatorFactory !== 'function') {
        throw new Error(
          `Unregistered node operator: ${node.type}`
        );
      }

      // Create context for the current node
      const nodeContext = {
        ...context,
        nodeId: node.id,
        workflowId,
      };

      let nodeOperator;

      try {
        nodeOperator = operatorFactory(
          node.data || {},
          nodeContext
        );
      } catch (error) {
        throw new Error(
          `Failed to create operator for node "${node.id}": ${error.message}`
        );
      }

      if (typeof nodeOperator !== 'function') {
        throw new Error(
          `Node "${node.id}" did not return a valid RxJS operator.`
        );
      }

      // Apply node operator and emit execution status
      current$ = current$.pipe(
        nodeOperator,

        tap((value) => {
          if (
            typeof context.emitNodeStatus === 'function'
          ) {
            try {
              context.emitNodeStatus({
                workflowId,
                nodeId: node.id,
                value,
                timestamp: new Date().toISOString(),
                passed: true,
              });
            } catch (error) {
              console.error(
                '[StreamCompiler] Node status emission failed:',
                error.message
              );
            }
          }
        })
      );
    }

    return current$;
  };
}
