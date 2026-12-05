const spreadsheetSafeText = (value) => {
  const text = String(value ?? '');
  return /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
};
const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

export function buildTelemetryCsv(points, field) {
  const rows = [['timestamp', 'sensorId', 'measurement', 'value']];
  for (const point of points) {
    const value = point.measurements?.[field];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const date = new Date(point.timestamp);
    const timestamp = Number.isNaN(date.getTime()) ? String(point.timestamp ?? '') : date.toISOString();
    rows.push([spreadsheetSafeText(timestamp), spreadsheetSafeText(point.meta?.sensorId ?? point.sensorId ?? ''), field, value]);
  }
  return `${rows.map((row) => row.map(quote).join(',')).join('\r\n')}\r\n`;
}
