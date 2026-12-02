
import { map, scan, filter, tap } from 'rxjs/operators';

export const nodeRegistry = {
  // 1. Sensor extraction operator
  sensor: (config = {}) => (source$) =>
    source$.pipe(
      map((reading) => {
        const field = config.field || 'temperature';
        const rawValue = reading?.[field];
        const value = Number(rawValue);

        if (
          rawValue === null ||
          rawValue === undefined ||
          rawValue === '' ||
          !Number.isFinite(value)
        ) {
          throw new Error(
            `Invalid sensor reading for field "${field}"`
          );
        }

        return value;
      })
    ),

  // 2. Moving average operator
  movingAverage: (config = {}) => (source$) => {
    const requestedSize = Number(config.windowSize) || 5;
    const size = Math.max(
      1,
      Math.min(100, Math.floor(requestedSize))
    );

    return source$.pipe(
      scan((buffer, value) => {
        const next = [...buffer, value];

        return next.length > size
          ? next.slice(-size)
          : next;
      }, []),

      map((buffer) => {
        const sum = buffer.reduce(
          (total, value) => total + value,
          0
        );

        return Math.round(
          (sum / buffer.length) * 10
        ) / 10;
      })
    );
  },

  // 3. Condition operator
  condition: (config = {}, context = {}) => (source$) => {
    const threshold = Number(config.value);
    const operator = config.operator;

    if (!Number.isFinite(threshold)) {
      throw new Error(
        'Condition threshold must be a valid number.'
      );
    }

    const operators = {
      '>': (value) => value > threshold,
      '<': (value) => value < threshold,
      '>=': (value) => value >= threshold,
      '<=': (value) => value <= threshold,
      '==': (value) => value === threshold,
      '!=': (value) => value !== threshold,
    };

    const compare = operators[operator];

    if (!compare) {
      throw new Error(
        `Unsupported condition operator: ${operator}`
      );
    }

    return source$.pipe(
      // Reset alert state whenever the condition becomes false
      tap((value) => {
        if (
          !compare(value) &&
          typeof context.resetAlertCondition === 'function'
        ) {
          context.resetAlertCondition();
        }
      }),

      // Only passing values continue to the SMS node
      filter((value) => compare(value))
    );
  },

  // 4. SMS alert action operator
  sms: (config = {}, context = {}) => (source$) =>
    source$.pipe(
      tap((value) => {
        if (
          typeof context.dispatchAlert !== 'function'
        ) {
          console.warn(
            '[NodeRegistry] Alert dispatcher is unavailable.'
          );
          return;
        }

        const message =
          config.message ||
          `Alert: Condition met with value ${value}`;

        Promise.resolve(
          context.dispatchAlert({
            nodeId: context.nodeId,
            recipient: config.recipient,
            message,
            value,
          })
        ).catch((error) => {
          console.error(
            '[NodeRegistry] Alert dispatch failed:',
            error.message
          );
        });
      })
    ),
};
