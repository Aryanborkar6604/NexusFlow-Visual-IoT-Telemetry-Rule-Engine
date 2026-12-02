import { Subject, filter, map, scan, share, throttleTime } from 'rxjs';

const types = new Set(['sensor', 'movingAverage', 'mathOperation', 'condition', 'alert']);
const operators = new Set(['gt', 'gte', 'lt', 'lte', 'eq']);
const validField = (field) => field === undefined || (typeof field === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(field));

export class RuleValidationError extends Error {
  constructor(message) { super(message); this.name = 'RuleValidationError'; }
}

export function validateRuleGraph(graph) {
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || graph.nodes.length < 2 || graph.nodes.length > 200 || graph.edges.length > 400) {
    throw new RuleValidationError('A graph must contain between 2 and 200 nodes and an edge list');
  }
  const byId = new Map();
  for (const node of graph.nodes) {
    if (!node || typeof node.id !== 'string' || !node.id || node.id.length > 128 || !types.has(node.type) || !node.data || typeof node.data !== 'object' || Array.isArray(node.data)) throw new RuleValidationError('Each node needs an id, supported type, and data object');
    if (byId.has(node.id)) throw new RuleValidationError(`Duplicate node id: ${node.id}`);
    byId.set(node.id, node);
  }
  const incoming = new Map(graph.nodes.map(({ id }) => [id, 0]));
  const outgoing = new Map(graph.nodes.map(({ id }) => [id, []]));
  const edgeKeys = new Set();
  for (const edge of graph.edges) {
    if (!byId.has(edge.source) || !byId.has(edge.target) || edge.source === edge.target) throw new RuleValidationError('Every connection must link two different nodes in this graph');
    const key = `${edge.source}:${edge.sourceHandle ?? ''}:${edge.target}`;
    if (edgeKeys.has(key)) throw new RuleValidationError('Duplicate connections are not allowed');
    edgeKeys.add(key);
    incoming.set(edge.target, incoming.get(edge.target) + 1);
    outgoing.get(edge.source).push(edge);
  }
  const sources = graph.nodes.filter((node) => node.type === 'sensor');
  if (sources.length !== 1) throw new RuleValidationError('A rule must have exactly one sensor source');
  if (!graph.nodes.some((node) => node.type === 'alert')) throw new RuleValidationError('A rule must contain at least one alert action');
  if (incoming.get(sources[0].id) !== 0) throw new RuleValidationError('The sensor source cannot have an incoming connection');
  if (graph.nodes.some((node) => node.id !== sources[0].id && incoming.get(node.id) !== 1)) throw new RuleValidationError('Each non-source node must have exactly one incoming connection');

  const color = new Map();
  const reachable = new Set();
  const order = [];
  const visit = (id) => {
    if (color.get(id) === 1) throw new RuleValidationError('Rule graph cannot contain cycles');
    if (color.get(id) === 2) return;
    color.set(id, 1); reachable.add(id);
    outgoing.get(id).forEach((edge) => visit(edge.target));
    color.set(id, 2);
    order.push(byId.get(id));
  };
  visit(sources[0].id);
  if (reachable.size !== graph.nodes.length) throw new RuleValidationError('Every node must be connected to the sensor source');
  for (const node of graph.nodes) {
    const next = outgoing.get(node.id);
    if (!next.length && node.type !== 'alert') throw new RuleValidationError(`Every path must end at an alert action (node ${node.id})`);
    if (node.type === 'alert' && next.length) throw new RuleValidationError(`Alert node ${node.id} must be a terminal action`);
    if (!validField(node.data.field)) throw new RuleValidationError(`Node ${node.id} has an invalid measurement field`);
    if (node.type === 'sensor' && (typeof node.data.sensorId !== 'string' || !node.data.sensorId.trim() || node.data.sensorId.length > 128)) throw new RuleValidationError(`Sensor node ${node.id} needs a sensorId no longer than 128 characters`);
    if (node.type === 'condition') {
      if (!operators.has(node.data.operator ?? 'gt')) throw new RuleValidationError(`Condition node ${node.id} has an unsupported operator`);
      if (!Number.isFinite(Number(node.data.value))) throw new RuleValidationError(`Condition node ${node.id} needs a numeric threshold`);
      const handles = next.map((edge) => String(edge.sourceHandle ?? '').toLowerCase());
      if (next.length > 2 || handles.some((handle) => handle && !['true', 'yes', 'pass', 'false', 'no', 'fail'].includes(handle))) throw new RuleValidationError(`Condition node ${node.id} has unsupported output handles`);
      if (next.length === 2 && (!(handles.some((handle) => ['true', 'yes', 'pass'].includes(handle))) || !(handles.some((handle) => ['false', 'no', 'fail'].includes(handle))))) throw new RuleValidationError(`Condition node ${node.id} needs one true and one false output`);
      if (new Set(handles).size !== handles.length) throw new RuleValidationError(`Condition node ${node.id} cannot have duplicate output handles`);
    }
    if (node.type === 'movingAverage' && (!Number.isInteger(Number(node.data.window)) || Number(node.data.window) < 1 || Number(node.data.window) > 10000)) throw new RuleValidationError(`Moving average node ${node.id} needs a window from 1 to 10000`);
    if (node.type === 'mathOperation' && (!validField(node.data.outputField) || !['add', 'subtract', 'multiply', 'divide', 'modulo'].includes(node.data.operation) || !Number.isFinite(Number(node.data.operand)))) throw new RuleValidationError(`Math node ${node.id} needs a supported operation, numeric operand, and valid output field`);
    if (node.type === 'alert') {
      if (node.data.cooldownSeconds !== undefined && (!Number.isInteger(Number(node.data.cooldownSeconds)) || Number(node.data.cooldownSeconds) < 0 || Number(node.data.cooldownSeconds) > 86400)) throw new RuleValidationError(`Alert node ${node.id} cooldown must be between 0 and 86400 seconds`);
      if (!node.data.phone && !node.data.webhookUrl) throw new RuleValidationError(`Alert node ${node.id} needs a phone number or webhook URL`);
      if (node.data.phone !== undefined && (typeof node.data.phone !== 'string' || node.data.phone.length > 128)) throw new RuleValidationError(`Alert node ${node.id} has an invalid phone number`);
      if (node.data.webhookUrl !== undefined) {
        try {
          if (typeof node.data.webhookUrl !== 'string' || node.data.webhookUrl.length > 2048) throw new Error();
          const url = new URL(node.data.webhookUrl);
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
        } catch { throw new RuleValidationError(`Alert node ${node.id} has an invalid webhook URL`); }
      }
    }
  }
  return { nodes: graph.nodes, edges: graph.edges, source: sources[0], outgoing, order: order.reverse() };
}

export function evaluateCondition(value, operator, threshold) {
  const right = Number(threshold);
  if (!Number.isFinite(value) || !Number.isFinite(right)) return false;
  return ({ gt: value > right, gte: value >= right, lt: value < right, lte: value <= right, eq: value === right })[operator ?? 'gt'] ?? false;
}
function edgeAcceptsCondition(edge, passed) {
  const handle = String(edge.sourceHandle ?? '').toLowerCase();
  if (passed) return !handle || ['true', 'yes', 'pass'].includes(handle);
  return ['false', 'no', 'fail'].includes(handle);
}

export function compileRuleGraph(graph, { ownerId, telemetry$, onAlert, initialHistory = {} }) {
  const validated = validateRuleGraph(graph);
  const nodeInputs = new Map(validated.nodes.filter((node) => node.type !== 'sensor').map((node) => [node.id, new Subject()]));
  const subscriptions = [];

  for (const node of validated.order) {
    const input$ = node.type === 'sensor'
      ? telemetry$.pipe(
        filter((frame) => frame.ownerId === ownerId && frame.telemetry.meta.sensorId === node.data.sensorId),
        map((frame) => {
          const field = node.data.field ?? Object.keys(frame.telemetry.measurements)[0];
          const value = Number(frame.telemetry.measurements[field]);
          return Number.isFinite(value) ? { telemetry: frame.telemetry, value, measurements: { ...frame.telemetry.measurements } } : null;
        }),
        filter(Boolean),
      )
      : nodeInputs.get(node.id).asObservable();

    let output$;
    if (node.type === 'movingAverage') {
      const field = node.data.field ?? validated.source.data.field ?? 'value';
      const window = Number(node.data.window ?? 5);
      const history = (initialHistory[node.id] ?? []).map(Number).filter(Number.isFinite);
      const seed = window > 1 ? history.slice(-(window - 1)) : [];
      output$ = input$.pipe(
        scan((state, event) => {
          const reading = Number(event.measurements[field] ?? event.value);
          if (!Number.isFinite(reading)) return { samples: state.samples, event: null };
          const samples = [...state.samples, reading].slice(-window);
          const average = samples.reduce((sum, sample) => sum + sample, 0) / samples.length;
          return { samples, event: { ...event, value: average, measurements: { ...event.measurements, [field]: average } } };
        }, { samples: seed, event: null }),
        filter((state) => state.event !== null),
        map((state) => state.event),
      );
    } else if (node.type === 'mathOperation') {
      output$ = input$.pipe(map((event) => {
        const field = node.data.field;
        const inputValue = Number(field ? event.measurements[field] ?? event.value : event.value);
        const operand = Number(node.data.operand);
        const value = ({
          add: inputValue + operand,
          subtract: inputValue - operand,
          multiply: inputValue * operand,
          divide: inputValue / operand,
          modulo: inputValue % operand,
        })[node.data.operation];
        if (!Number.isFinite(value)) return null;
        const outputField = node.data.outputField ?? 'result';
        return { ...event, value, measurements: { ...event.measurements, [outputField]: value } };
      }), filter(Boolean));
    } else if (node.type === 'condition') {
      output$ = input$.pipe(map((event) => {
        const value = Number(node.data.field ? event.measurements[node.data.field] ?? event.value : event.value);
        return { ...event, __conditionPassed: evaluateCondition(value, node.data.operator, node.data.value) };
      }));
    } else {
      output$ = input$;
    }

    output$ = output$.pipe(share());
    if (node.type === 'alert') {
      const cooldownSeconds = Number(node.data.cooldownSeconds ?? 0);
      const alert$ = cooldownSeconds > 0 ? output$.pipe(throttleTime(cooldownSeconds * 1000, undefined, { leading: true, trailing: false })) : output$;
      subscriptions.push(alert$.subscribe({
        next: (event) => Promise.resolve(onAlert({ telemetry: event.telemetry, measurements: event.measurements, node })).catch((error) => console.error(`Alert node ${node.id} failed`, error)),
        error: (error) => console.error(`Rule node ${node.id} stream failed`, error),
      }));
      continue;
    }

    for (const edge of validated.outgoing.get(node.id) ?? []) {
      const routed$ = node.type === 'condition'
        ? output$.pipe(
          filter((event) => edgeAcceptsCondition(edge, event.__conditionPassed)),
          map(({ __conditionPassed, ...event }) => event),
        )
        : output$;
      subscriptions.push(routed$.subscribe({
        next: (event) => nodeInputs.get(edge.target)?.next(event),
        error: (error) => console.error(`Rule edge ${edge.id ?? `${edge.source}->${edge.target}`} failed`, error),
      }));
    }
  }

  return {
    close() {
      subscriptions.forEach((subscription) => subscription.unsubscribe());
      nodeInputs.forEach((subject) => subject.complete());
    },
  };
}
