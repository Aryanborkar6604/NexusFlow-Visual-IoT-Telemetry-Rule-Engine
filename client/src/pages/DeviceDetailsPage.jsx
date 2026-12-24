
import React, { useEffect, useState, useCallback } from 'react';
import { apiClient } from '../services/apiClient.js';
import { useSocket } from '../context/SocketContext.jsx';
import {
  Cpu,
  Activity,
  Thermometer,
  Gauge,
  Droplets,
  RefreshCw,
  Download,
  MapPin,
  Clock,
  AlertCircle,
  ArrowLeft,
  Wifi,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const DISPLAY_LIMIT = 30;

export function DeviceDetailsPage() {
  const { socket, isConnected } = useSocket();

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState('');
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [error, setError] = useState('');

  // Load registered devices
  const loadDevices = useCallback(async () => {
    try {
      const response = await apiClient.get('/devices');

      const list = Array.isArray(response.data)
        ? response.data
        : response.data.devices || [];

      setDevices(list);

      if (list.length > 0) {
        setSelectedDeviceId((current) => {
          const exists = list.some(
            (device) => device.deviceId === current
          );
          return exists ? current : list[0].deviceId;
        });
      } else {
        setSelectedDeviceId('');
      }

      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to load devices.'
      );
      return false;
    }
  }, []);

  // Load saved telemetry history
  const loadHistory = useCallback(async () => {
    if (!selectedDeviceId) return false;

    try {
      setError('');

      const response = await apiClient.get(
        '/telemetry/history',
        {
          params: {
            deviceId: selectedDeviceId,
            limit: DISPLAY_LIMIT,
          },
        }
      );

      const history = Array.isArray(response.data.readings)
        ? response.data.readings
        : [];

      setReadings(history.slice(-DISPLAY_LIMIT));
      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to load telemetry history.'
      );
      return false;
    }
  }, [selectedDeviceId]);

  // Initialize device list
  useEffect(() => {
    async function initialize() {
      setLoading(true);
      await loadDevices();
      setLoading(false);
    }

    initialize();
  }, [loadDevices]);

  // Load history whenever selected device changes
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Real-time Socket.IO telemetry listener
  useEffect(() => {
    if (!socket) return;

    const handleTelemetryUpdate = (reading) => {
      if (!reading || !reading.deviceId) return;

      // Update matching device status and latest reading time
      setDevices((prev) =>
        prev.map((device) =>
          device.deviceId === reading.deviceId
            ? {
                ...device,
                status: 'online',
                lastSeen:
                  reading.timestamp || new Date().toISOString(),
                lastReading: reading,
              }
            : device
        )
      );

      // Update details only for the selected device
      if (reading.deviceId !== selectedDeviceId) return;

      setReadings((prev) => {
        // Avoid duplicate readings
        const alreadyExists = prev.some(
          (item) =>
            item.timestamp === reading.timestamp &&
            item.deviceId === reading.deviceId &&
            item.temperature === reading.temperature &&
            item.pressure === reading.pressure &&
            item.humidity === reading.humidity
        );

        if (alreadyExists) return prev;

        // Keep only the latest 30 readings
        const updated = [...prev, reading];

        return updated.slice(-DISPLAY_LIMIT);
      });
    };

    socket.on('telemetry:update', handleTelemetryUpdate);

    return () => {
      socket.off('telemetry:update', handleTelemetryUpdate);
    };
  }, [socket, selectedDeviceId]);

  // Manual refresh with visible spinning animation
  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    setRefreshStatus('');
    setError('');

    const minimumSpinTime = new Promise((resolve) =>
      setTimeout(resolve, 700)
    );

    try {
      const [devicesLoaded, historyLoaded] = await Promise.all([
        loadDevices(),
        loadHistory(),
        minimumSpinTime,
      ]);

      // Both loaders return true only when their API request succeeds.

      if (devicesLoaded && historyLoaded) {
        const refreshedAt = new Date();
        setLastRefreshed(refreshedAt);
        setRefreshStatus(
          `Data refreshed successfully at ${refreshedAt.toLocaleTimeString()}`
        );
      } else {
        setRefreshStatus(
          'Refresh failed. Check the error message and try again.'
        );
      }
    } catch (err) {
      setRefreshStatus('Refresh failed. Please try again.');
      setError(err.message || 'Unable to refresh device data.');
    } finally {
      setRefreshing(false);
    }
  };

  // Export the currently loaded telemetry readings as CSV.
  const handleExportCSV = () => {
    if (!readings.length || !selectedDeviceId) {
      setError('No telemetry readings available to export.');
      return;
    }

    const headers = [
      'Timestamp',
      'Device ID',
      'Temperature (C)',
      'Pressure (bar)',
      'Humidity (%)',
    ];

    const escapeCSV = (value) => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = readings.map((reading) => [
      reading.timestamp || '',
      reading.deviceId || selectedDeviceId,
      reading.temperature ?? '',
      reading.pressure ?? '',
      reading.humidity ?? '',
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\\r\\n');

    // Add a UTF-8 BOM so Excel opens the CSV with the correct encoding.
    const blob = new Blob(['\\uFEFF', csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeDeviceId = selectedDeviceId.replace(/[^a-z0-9_-]/gi, '_');

    link.href = url;
    link.download = `${safeDeviceId}_telemetry_history.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const selectedDevice = devices.find(
    (device) => device.deviceId === selectedDeviceId
  );

  // Latest reading
  const latestReading =
    readings.length > 0
      ? readings[readings.length - 1]
      : selectedDevice?.lastReading || null;

  const temperature = Number(latestReading?.temperature);

  // Use the selected device's configured threshold
  const temperatureThreshold =
    Number(selectedDevice?.temperatureThreshold ?? 80);

  const temperatureWarning =
    latestReading &&
    Number.isFinite(temperature) &&
    temperature > temperatureThreshold;

  // Format sensor values
  const formatValue = (value, unit) => {
    if (value === undefined || value === null) {
      return '--';
    }

    return `${value} ${unit}`;
  };

  // Format date and time
  const formatDate = (timestamp) => {
    if (!timestamp) return '--';

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return '--';
    }

    return date.toLocaleString();
  };

  // Chart data - latest 30 readings only
  const chartReadings = readings.slice(-DISPLAY_LIMIT);

  const temperatureValues = chartReadings
    .map((reading) => Number(reading.temperature))
    .filter((value) => Number.isFinite(value));

  const chartWidth = 700;
  const chartHeight = 220;
  const chartPadding = 25;

  const minTemp = temperatureValues.length
    ? Math.min(...temperatureValues)
    : 0;

  const maxTemp = temperatureValues.length
    ? Math.max(...temperatureValues)
    : 100;

  const tempRange = maxTemp - minTemp || 1;

  const chartPoints = temperatureValues.map(
    (value, index) => {
      const x =
        chartPadding +
        (index / Math.max(temperatureValues.length - 1, 1)) *
          (chartWidth - chartPadding * 2);

      const y =
        chartHeight -
        chartPadding -
        ((value - minTemp) / tempRange) *
          (chartHeight - chartPadding * 2);

      return `${x},${y}`;
    }
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-400">
        Loading device details...
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/devices"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Device Management
          </Link>

          <h1 className="text-2xl font-bold text-white">
            Device Details & Telemetry
          </h1>

          <p className="text-sm text-slate-400 mt-1">
            Monitor equipment readings and historical data in real time.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Socket connection status */}
          <span
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
              isConnected
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-red-500/10 text-red-400'
            }`}
          >
            {isConnected ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}

            {isConnected ? 'LIVE CONNECTION' : 'RECONNECTING'}
          </span>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            disabled={!readings.length}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white"
            title="Download telemetry history as CSV"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Refresh feedback */}
      {(refreshStatus || lastRefreshed) && (
        <div
          className={`text-sm ${
            refreshStatus.startsWith('Refresh failed')
              ? 'text-red-400'
              : 'text-emerald-400'
          }`}
          role="status"
          aria-live="polite"
        >
          {refreshStatus ||
            `Last refreshed: ${lastRefreshed.toLocaleTimeString()}`}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
          <AlertCircle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      )}

      {/* Temperature warning */}
      {temperatureWarning && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-400">
          <AlertTriangle className="w-5 h-5" />

          <div>
            <p className="font-semibold">
              High Temperature Warning
            </p>

            <p className="text-sm">
              The selected device temperature is above its configured threshold of{' '}
              {temperatureThreshold}°C.
              Current reading: {temperature}°C
            </p>
          </div>
        </div>
      )}

      {/* Device Selector */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <label className="block text-sm text-slate-400 mb-2">
          Select Device
        </label>

        <select
          value={selectedDeviceId}
          onChange={(e) => setSelectedDeviceId(e.target.value)}
          className="w-full sm:max-w-md bg-slate-950 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
        >
          {devices.map((device) => (
            <option
              key={device.deviceId}
              value={device.deviceId}
            >
              {device.name} ({device.deviceId})
            </option>
          ))}
        </select>
      </div>

      {!selectedDevice && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
          No devices found. Register a device in Device Management first.
        </div>
      )}

      {selectedDevice && (
        <>
          {/* Device Information */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
                  <Cpu className="w-7 h-7" />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    {selectedDevice.name}
                  </h2>

                  <p className="text-sm text-slate-400 font-mono">
                    {selectedDevice.deviceId}
                  </p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-sm font-medium w-fit ${
                  selectedDevice.status === 'online'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : selectedDevice.status === 'maintenance'
                    ? 'bg-yellow-500/10 text-yellow-400'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {selectedDevice.status || 'offline'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="flex items-center gap-3 text-slate-400">
                <Cpu className="w-4 h-4 text-blue-400" />

                <div>
                  <p className="text-xs">Device Type</p>

                  <p className="text-sm text-white">
                    {selectedDevice.deviceType || '--'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-400">
                <MapPin className="w-4 h-4 text-purple-400" />

                <div>
                  <p className="text-xs">Location</p>

                  <p className="text-sm text-white">
                    {selectedDevice.location || '--'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-400">
                <Clock className="w-4 h-4 text-emerald-400" />

                <div>
                  <p className="text-xs">Last Seen</p>

                  <p className="text-sm text-white">
                    {formatDate(selectedDevice.lastSeen)}
                  </p>
                </div>
              </div>
            </div>

            {/* Device Thresholds */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-800">
              <div>
                <p className="text-xs text-slate-400">
                  Temperature Threshold
                </p>
                <p className="text-sm font-semibold text-orange-400 mt-1">
                  {selectedDevice.temperatureThreshold ?? 80} °C
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Pressure Threshold
                </p>
                <p className="text-sm font-semibold text-blue-400 mt-1">
                  {selectedDevice.pressureThreshold ?? 120} bar
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">
                  Humidity Threshold
                </p>
                <p className="text-sm font-semibold text-cyan-400 mt-1">
                  {selectedDevice.humidityThreshold ?? 80} %
                </p>
              </div>
            </div>

            {selectedDevice.description && (
              <p className="mt-5 pt-4 border-t border-slate-800 text-sm text-slate-400">
                {selectedDevice.description}
              </p>
            )}
          </div>

          {/* Current Readings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Temperature */}
            <div
              className={`bg-slate-900 border rounded-xl p-5 ${
                temperatureWarning
                  ? 'border-orange-500/50'
                  : 'border-slate-800'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <Thermometer className="w-5 h-5 text-orange-400" />

                <p className="text-sm text-slate-400">
                  Temperature
                </p>
              </div>

              <p
                className={`text-3xl font-bold ${
                  temperatureWarning
                    ? 'text-red-400'
                    : 'text-orange-400'
                }`}
              >
                {formatValue(latestReading?.temperature, '°C')}
              </p>
            </div>

            {/* Pressure */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Gauge className="w-5 h-5 text-blue-400" />

                <p className="text-sm text-slate-400">
                  Pressure
                </p>
              </div>

              <p className="text-3xl font-bold text-blue-400">
                {formatValue(latestReading?.pressure, 'bar')}
              </p>
            </div>

            {/* Humidity */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Droplets className="w-5 h-5 text-cyan-400" />

                <p className="text-sm text-slate-400">
                  Humidity
                </p>
              </div>

              <p className="text-3xl font-bold text-cyan-400">
                {formatValue(latestReading?.humidity, '%')}
              </p>
            </div>
          </div>

          {/* Temperature History Chart */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Temperature History
                </h2>

                <p className="text-xs text-slate-400 mt-1">
                  Latest {chartReadings.length} readings for{' '}
                  {selectedDevice.deviceId}
                </p>
              </div>

              <Activity className="w-5 h-5 text-orange-400" />
            </div>

            {temperatureValues.length > 1 ? (
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full min-w-[500px] h-64"
                  role="img"
                  aria-label="Temperature history line chart"
                >
                  <line
                    x1={chartPadding}
                    y1={chartHeight - chartPadding}
                    x2={chartWidth - chartPadding}
                    y2={chartHeight - chartPadding}
                    stroke="#475569"
                  />

                  <line
                    x1={chartPadding}
                    y1={chartPadding}
                    x2={chartPadding}
                    y2={chartHeight - chartPadding}
                    stroke="#475569"
                  />

                  <polyline
                    points={chartPoints.join(' ')}
                    fill="none"
                    stroke="#fb923c"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  <text
                    x={chartPadding}
                    y={15}
                    fill="#94a3b8"
                    fontSize="12"
                  >
                    {maxTemp} °C
                  </text>

                  <text
                    x={chartPadding}
                    y={chartHeight - 5}
                    fill="#94a3b8"
                    fontSize="12"
                  >
                    {minTemp} °C
                  </text>
                </svg>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400">
                Not enough temperature readings to display a chart.
              </div>
            )}
          </div>

          {/* Telemetry History Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white">
                Telemetry History
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                Latest {readings.length} readings
                {isConnected
                  ? ' · Live updates enabled'
                  : ' · Waiting for connection'}
              </p>
            </div>

            {/* Fixed-height scrollable history */}
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-950 text-slate-400 sticky top-0 z-10">
                  <tr>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Temperature</th>
                    <th className="p-4">Pressure</th>
                    <th className="p-4">Humidity</th>
                  </tr>
                </thead>

                <tbody>
                  {readings.length > 0 ? (
                    [...readings]
                      .slice(-DISPLAY_LIMIT)
                      .reverse()
                      .map((reading, index) => (
                        <tr
                          key={`${reading.timestamp}-${index}`}
                          className="border-t border-slate-800 hover:bg-slate-800/50"
                        >
                          <td className="p-4 text-slate-400 whitespace-nowrap">
                            {formatDate(reading.timestamp)}
                          </td>

                          <td className="p-4 text-orange-400">
                            {formatValue(reading.temperature, '°C')}
                          </td>

                          <td className="p-4 text-blue-400">
                            {formatValue(reading.pressure, 'bar')}
                          </td>

                          <td className="p-4 text-cyan-400">
                            {formatValue(reading.humidity, '%')}
                          </td>
                        </tr>
                      ))
                  ) : (
                    <tr>
                      <td
                        colSpan="4"
                        className="p-8 text-center text-slate-400"
                      >
                        No telemetry history available for this device yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DeviceDetailsPage;
