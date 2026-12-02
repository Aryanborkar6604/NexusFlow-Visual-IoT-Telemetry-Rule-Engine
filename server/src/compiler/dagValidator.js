
const ALLOWED_NODE_TYPES = new Set([
  'sensor',
  'movingAverage',
  'condition',
  'sms',
]);

const ALLOWED_OPERATORS = new Set([
  '>',
  '<',
  '>=',
  '<=',
  '==',
  '!=',
]);

export function validateWorkflowGraph(workflow) {
  if (!workflow || typeof workflow !== 'object') {
    throw new Error('A valid workflow object is required.');
  }

  const { nodes, edges } = workflow;

  // 1. Validate workflow structure
  if (!Array.isArray(nodes) || nodes.length === 0) {
    throw new Error('Workflow must contain at least one node.');
  }

  if (!Array.isArray(edges)) {
    throw new Error('Workflow edges must be an array.');
  }

  const nodeMap = new Map();
  const adjList = new Map();
  const inDegree = new Map();
  const outDegree = new Map();

  // 2. Validate nodes
  for (const node of nodes) {
    if (
      !node ||
      typeof node.id !== 'string' ||
      !node.id.trim()
    ) {
      throw new Error('Every node must have a valid string ID.');
    }

    if (nodeMap.has(node.id)) {
      throw new Error(`Duplicate node ID: "${node.id}".`);
    }

    if (!ALLOWED_NODE_TYPES.has(node.type)) {
      throw new Error(
        `Unknown node type "${node.type}" on node "${node.id}".`
      );
    }

    const data = node.data || {};

    if (
      typeof data !== 'object' ||
      Array.isArray(data)
    ) {
      throw new Error(
        `Invalid configuration for node "${node.id}".`
      );
    }

    // Sensor validation
    if (node.type === 'sensor') {
      if (
        typeof data.deviceId !== 'string' ||
        !data.deviceId.trim()
      ) {
        throw new Error(
          `Sensor "${node.id}" requires a valid deviceId.`
        );
      }

      if (
        typeof data.field !== 'string' ||
        !data.field.trim()
      ) {
        throw new Error(
          `Sensor "${node.id}" requires a field, such as temperature.`
        );
      }
    }

    // Moving average validation
    if (node.type === 'movingAverage') {
      const windowSize = Number(data.windowSize);

      if (
        !Number.isInteger(windowSize) ||
        windowSize < 1 ||
        windowSize > 100
      ) {
        throw new Error(
          `MovingAverage "${node.id}" windowSize must be an integer between 1 and 100.`
        );
      }
    }

    // Condition validation
    if (node.type === 'condition') {
      if (!ALLOWED_OPERATORS.has(data.operator)) {
        throw new Error(
          `Condition "${node.id}" has an unsupported operator.`
        );
      }

      if (
        data.value === null ||
        data.value === undefined ||
        data.value === '' ||
        !Number.isFinite(Number(data.value))
      ) {
        throw new Error(
          `Condition "${node.id}" requires a valid numeric value.`
        );
      }
    }

    // SMS validation
    if (node.type === 'sms') {
      if (
        typeof data.recipient !== 'string' ||
        !data.recipient.trim()
      ) {
        throw new Error(
          `SMS node "${node.id}" requires a recipient.`
        );
      }

      if (
        data.message !== undefined &&
        typeof data.message !== 'string'
      ) {
        throw new Error(
          `SMS node "${node.id}" message must be text.`
        );
      }
    }

    nodeMap.set(node.id, node);
    adjList.set(node.id, []);
    inDegree.set(node.id, 0);
    outDegree.set(node.id, 0);
  }

  // 3. Require exactly one sensor
  const sensorNodes = nodes.filter(
    (node) => node.type === 'sensor'
  );

  if (sensorNodes.length !== 1) {
    throw new Error(
      'A workflow must contain exactly one sensor node.'
    );
  }

  // 4. Validate edges
  const edgeSet = new Set();

  for (const edge of edges) {
    if (!edge?.source || !edge?.target) {
      throw new Error('Every edge must have a source and target.');
    }

    if (
      !nodeMap.has(edge.source) ||
      !nodeMap.has(edge.target)
    ) {
      throw new Error(
        `Invalid edge: "${edge.source}" -> "${edge.target}".`
      );
    }

    const edgeKey = `${edge.source}->${edge.target}`;

    if (edgeSet.has(edgeKey)) {
      throw new Error(
        `Duplicate connection: "${edgeKey}".`
      );
    }

    edgeSet.add(edgeKey);

    adjList.get(edge.source).push(edge.target);

    inDegree.set(
      edge.target,
      inDegree.get(edge.target) + 1
    );

    outDegree.set(
      edge.source,
      outDegree.get(edge.source) + 1
    );
  }

  // 5. Validate workflow structure
  const sensorNode = sensorNodes[0];

  if (inDegree.get(sensorNode.id) !== 0) {
    throw new Error('Sensor node cannot have incoming connections.');
  }

  for (const node of nodes) {
    if (
      node.type !== 'sensor' &&
      inDegree.get(node.id) === 0
    ) {
      throw new Error(
        `Node "${node.id}" is disconnected from the sensor.`
      );
    }

    if (
      ['condition', 'movingAverage', 'sms'].includes(node.type) &&
      inDegree.get(node.id) !== 1
    ) {
      throw new Error(
        `Node "${node.id}" must have exactly one incoming connection.`
      );
    }

    if (
      node.type === 'sms' &&
      outDegree.get(node.id) > 0
    ) {
      throw new Error(
        `SMS node "${node.id}" must be a terminal node.`
      );
    }

    // Current compiler supports sequential workflows only.
    if (outDegree.get(node.id) > 1) {
      throw new Error(
        `Node "${node.id}" has multiple outgoing connections. Branching workflows are not supported yet.`
      );
    }
  }

  // 6. Detect cycles using DFS
  const state = new Map(
    nodes.map((node) => [node.id, 0])
  );

  function dfs(nodeId, path = []) {
    state.set(nodeId, 1);
    path.push(nodeId);

    for (const neighbor of adjList.get(nodeId)) {
      if (state.get(neighbor) === 1) {
        throw new Error(
          `Cycle detected: ${path.join(' -> ')} -> ${neighbor}`
        );
      }

      if (state.get(neighbor) === 0) {
        dfs(neighbor, path);
      }
    }

    path.pop();
    state.set(nodeId, 2);
  }

  for (const node of nodes) {
    if (state.get(node.id) === 0) {
      dfs(node.id);
    }
  }

  // 7. Ensure all nodes are reachable from the sensor
  const visited = new Set();

  function visit(nodeId) {
    if (visited.has(nodeId)) return;

    visited.add(nodeId);

    for (const neighbor of adjList.get(nodeId)) {
      visit(neighbor);
    }
  }

  visit(sensorNode.id);

  if (visited.size !== nodes.length) {
    throw new Error(
      'Some workflow nodes are not connected to the sensor.'
    );
  }

  return true;
}
