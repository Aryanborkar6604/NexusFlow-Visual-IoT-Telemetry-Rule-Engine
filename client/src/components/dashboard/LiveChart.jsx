import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Activity, Thermometer, Gauge, Droplets, Power, Layers } from 'lucide-react';

function CustomTelemetryTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-[#0b101b]/95 border border-white/[0.1] backdrop-blur-xl px-3 py-2.5 shadow-2xl shadow-black/70">
      <div className="text-[10px] font-mono text-slate-400 mb-1.5 pb-1 border-b border-white/[0.06]">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveChart({
  dataPoints = [],
  currentReading,
  deviceId = 'TURBINE_001',
  runningDevices = [],
  onSelectDevice,
  isOnline = true,
  threshold = 80,
}) {
  const [selectedMetric, setSelectedMetric] = useState('temperature');

  const chartData = useMemo(() => {
    return dataPoints.map((dp, idx) => {
      const time = new Date(dp.timestamp);
      return {
        index: idx,
        timeStr: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        temperature: dp.temperature,
        pressure: dp.pressure,
        humidity: dp.humidity,
      };
    });
  }, [dataPoints]);

  const latestVal = currentReading?.[selectedMetric];
  const isAboveThreshold =
    (selectedMetric === 'temperature' || selectedMetric === 'all') &&
    currentReading?.temperature !== undefined &&
    currentReading.temperature > threshold;

  const metricConfig = {
    temperature: { label: 'Temp', fullLabel: 'Temperature (°C)', unit: '°C', color: '#38bdf8', icon: Thermometer },
    pressure: { label: 'Pressure', fullLabel: 'Pressure (PSI)', unit: 'PSI', color: '#f59e0b', icon: Gauge },
    humidity: { label: 'Humidity', fullLabel: 'Humidity (%)', unit: '%', color: '#34d399', icon: Droplets },
    all: { label: 'All', fullLabel: 'Tri-Sensor Overview', unit: 'All', color: '#818cf8', icon: Layers },
  };

  const currentCfg = metricConfig[selectedMetric];

  const stats = useMemo(() => {
    if (chartData.length === 0) return { min: '--', max: '--', avg: '--' };
    const metricKey = selectedMetric === 'all' ? 'temperature' : selectedMetric;
    const vals = chartData
      .map((d) => d[metricKey])
      .filter((v) => v !== undefined && !isNaN(v));
    if (vals.length === 0) return { min: '--', max: '--', avg: '--' };
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const sum = vals.reduce((a, b) => a + b, 0);
    const avg = Math.round((sum / vals.length) * 10) / 10;
    return { min, max, avg };
  }, [chartData, selectedMetric]);

  return (
    <div className="nf-panel rounded-2xl p-5 flex flex-col">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-white tracking-tight">Live Telemetry</h2>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-white/[0.05] text-slate-300 border border-white/[0.07]">
              {deviceId}
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 mt-2 tabular-nums">
            <span
              className={`text-2xl sm:text-3xl font-bold font-mono tracking-tight ${
                isAboveThreshold ? 'text-rose-400' : 'text-white'
              }`}
            >
              {selectedMetric === 'all'
                ? `${currentReading?.temperature ?? '--'}°C`
                : latestVal !== undefined
                ? `${latestVal}`
                : '--'}
              {selectedMetric !== 'all' && (
                <span className="text-sm font-medium text-slate-500 ml-1">{currentCfg.unit}</span>
              )}
            </span>
            {selectedMetric === 'all' && (
              <span className="text-sm font-mono text-amber-300/90">
                {currentReading?.pressure ?? '--'} PSI · {currentReading?.humidity ?? '--'}%
              </span>
            )}
            {isAboveThreshold && (
              <span className="text-[10px] bg-rose-500/15 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-md font-mono font-semibold">
                OVER {threshold}°C
              </span>
            )}
          </div>
        </div>

        {/* Segmented Metric Tabs */}
        <div className="flex items-center gap-1 nf-well p-1 rounded-xl">
          {Object.entries(metricConfig).map(([key, cfg]) => {
            const Icon = cfg.icon;
            const isSelected = selectedMetric === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedMetric(key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white/[0.1] text-white font-semibold ring-1 ring-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: isSelected ? cfg.color : undefined }} />
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Active Stream Switcher */}
      {runningDevices && runningDevices.length > 0 && (
        <div className="flex items-center gap-1.5 py-3 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
            Stream:
          </span>
          {runningDevices.map((d) => {
            const isSelected = d.deviceId === deviceId;
            const temp = d.lastReading?.temperature;
            const isHot = temp !== undefined && temp > threshold;
            return (
              <button
                key={d.deviceId}
                type="button"
                onClick={() => onSelectDevice && onSelectDevice(d.deviceId)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-blue-500/15 text-blue-200 border-blue-500/40 font-semibold'
                    : 'bg-white/[0.02] hover:bg-white/[0.06] text-slate-400 hover:text-slate-200 border-white/[0.06]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isHot ? 'bg-rose-400' : isSelected ? 'bg-blue-400' : 'bg-emerald-400'
                  }`}
                />
                <span>{d.deviceId}</span>
                {temp !== undefined && (
                  <span className={isHot ? 'text-rose-300 font-semibold' : 'text-slate-500'}>
                    {temp}°
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {!isOnline && (
        <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <Power className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{deviceId} is currently on standby.</span>
          </span>
          <span className="text-[11px] text-amber-300/80 font-mono">Power ON to resume stream</span>
        </div>
      )}

      {/* Chart Area */}
      <div className="h-[300px] w-full mt-1">
        {chartData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs space-y-2 rounded-xl nf-well">
            <Activity className="w-5 h-5 text-sky-400/70" />
            <p>Waiting for 1Hz sensor frames from {deviceId}…</p>
          </div>
        ) : selectedMetric === 'all' ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
              <CartesianGrid stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="timeStr"
                stroke="#475569"
                tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke="#475569"
                tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTelemetryTooltip />} cursor={{ stroke: 'rgba(148,163,184,0.2)', strokeDasharray: '4 4' }} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px', color: '#94a3b8' }} iconType="circle" />
              <ReferenceLine
                y={threshold}
                stroke="rgba(244, 63, 94, 0.65)"
                strokeDasharray="4 4"
                label={{
                  value: `${threshold}°C limit`,
                  fill: '#fb7185',
                  fontSize: 10,
                  position: 'insideTopRight',
                }}
              />
              <Line
                type="monotone"
                name="Temp (°C)"
                dataKey="temperature"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#38bdf8', stroke: '#070a10', strokeWidth: 2 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                name="Pressure (PSI)"
                dataKey="pressure"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#f59e0b', stroke: '#070a10', strokeWidth: 2 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                name="Humidity (%)"
                dataKey="humidity"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#34d399', stroke: '#070a10', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id={`metricGradient-${selectedMetric}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={currentCfg.color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={currentCfg.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="timeStr"
                stroke="#475569"
                tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke="#475569"
                tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTelemetryTooltip />} cursor={{ stroke: 'rgba(148,163,184,0.2)', strokeDasharray: '4 4' }} />
              {selectedMetric === 'temperature' && (
                <ReferenceLine
                  y={threshold}
                  stroke="rgba(244, 63, 94, 0.65)"
                  strokeDasharray="4 4"
                  label={{
                    value: `${threshold}°C limit`,
                    fill: '#fb7185',
                    fontSize: 10,
                    position: 'insideTopRight',
                  }}
                />
              )}
              <Area
                type="monotone"
                name={currentCfg.fullLabel}
                dataKey={selectedMetric}
                stroke={currentCfg.color}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#metricGradient-${selectedMetric})`}
                dot={false}
                activeDot={{ r: 4, fill: currentCfg.color, stroke: '#070a10', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Window Stats Footer */}
      <div className="mt-4 pt-3 border-t border-white/[0.06] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
        <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 uppercase">Min</span>
          <span className="font-semibold text-slate-200">
            {stats.min} {selectedMetric === 'all' ? '°C' : currentCfg.unit}
          </span>
        </div>
        <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 uppercase">Avg</span>
          <span className="font-semibold text-slate-200">
            {stats.avg} {selectedMetric === 'all' ? '°C' : currentCfg.unit}
          </span>
        </div>
        <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 uppercase">Max</span>
          <span
            className={`font-semibold ${
              typeof stats.max === 'number' && stats.max > threshold && (selectedMetric === 'temperature' || selectedMetric === 'all')
                ? 'text-rose-400'
                : 'text-slate-200'
            }`}
          >
            {stats.max} {selectedMetric === 'all' ? '°C' : currentCfg.unit}
          </span>
        </div>
        <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 uppercase">Samples</span>
          <span className="font-semibold text-emerald-400">{chartData.length}</span>
        </div>
      </div>
    </div>
  );
}
