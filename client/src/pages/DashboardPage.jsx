import React from 'react';
import { useTelemetry } from '../hooks/useTelemetry.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useMachines } from '../context/MachineContext.jsx';
import { DeviceList } from '../components/dashboard/DeviceList.jsx';
import { LiveChart } from '../components/dashboard/LiveChart.jsx';
import { AlertFeed } from '../components/dashboard/AlertFeed.jsx';
import { RunningMachinesPanel } from '../components/dashboard/RunningMachinesPanel.jsx';
import {
  ShieldCheck,
  Server,
  Gauge,
  Thermometer,
  PlaySquare,
  Square,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export function DashboardPage() {
  const { selectedDeviceId, setSelectedDeviceId, alerts } = useMachines();

  const {
    dataPoints,
    currentReading,
    devices,
    runningDevices,
    standbyDevices,
    capacity,
    fleetStats,
    capacityError,
    clearCapacityError,
    togglePower,
    bulkTogglePower,
  } = useTelemetry(selectedDeviceId, 30);
  const { isConnected } = useSocket();

  const selectedDevice = devices.find((d) => d.deviceId === selectedDeviceId);
  const isSelectedOnline = selectedDevice ? selectedDevice.status === 'online' : true;

  const handleTogglePower = async (deviceId) => {
    await togglePower(deviceId);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Clean Executive Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Industrial Plant 01
            </h1>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
              FACTORY_01
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${
                isConnected
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isConnected ? '1Hz Stream Synced' : 'Reconnecting'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time RxJS telemetry pipeline, fleet actuators, and automated overheat sentinel.
          </p>
        </div>

        {/* Single Home for Fleet Bulk Power Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => bulkTogglePower && bulkTogglePower('start_all')}
            disabled={fleetStats.activeCount === devices.length}
            title="Start all factory equipment simultaneously"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-200 border border-emerald-500/30 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <PlaySquare className="w-3.5 h-3.5" />
            <span>Start All</span>
          </button>

          <button
            type="button"
            onClick={() => bulkTogglePower && bulkTogglePower('stop_all')}
            disabled={fleetStats.activeCount === 0}
            title="Emergency standby — power down all running equipment"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/[0.03] hover:bg-red-500/15 text-slate-300 hover:text-red-300 border border-white/[0.08] hover:border-red-500/30 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Square className="w-3.5 h-3.5 text-red-400" />
            <span>Standby All</span>
          </button>
        </div>
      </div>

      {/* Crisp 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        {/* KPI 1: Fleet Capacity */}
        <div className="nf-panel-interactive rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Fleet Capacity
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <Server className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono text-white tracking-tight">
                {fleetStats.activeCount}
                <span className="text-sm font-medium text-slate-500"> / {devices.length}</span>
              </span>
              <span className="text-xs font-semibold font-mono text-blue-400">
                {capacity.loadPercent}% load
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  capacity.loadPercent > 100
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                }`}
                style={{ width: `${Math.min(100, capacity.loadPercent)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
              <span>Nominal: {capacity.maxCapacity} units</span>
              <span className="text-emerald-400 font-medium capitalize text-[10px]">
                {capacity.status.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Mean Temperature */}
        <div
          className={`nf-panel-interactive rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden ${
            fleetStats.hasOverheat ? 'border-red-500/35' : ''
          }`}
        >
          {fleetStats.hasOverheat && (
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent" />
          )}
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Mean Temperature
            </span>
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                fleetStats.hasOverheat
                  ? 'bg-red-500/10 text-red-400 border-red-500/25'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              <Thermometer className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`text-2xl font-bold font-mono tracking-tight ${
                  fleetStats.hasOverheat ? 'text-red-400' : 'text-white'
                }`}
              >
                {fleetStats.activeCount > 0 ? `${fleetStats.avgTemp}°C` : '--'}
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {fleetStats.activeCount} active
              </span>
            </div>
            <p
              className={`text-[11px] mt-3 flex items-center gap-1.5 font-medium ${
                fleetStats.hasOverheat ? 'text-red-300' : 'text-emerald-400/90'
              }`}
            >
              {fleetStats.hasOverheat ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>Unit above 80°C threshold</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>All active units nominal</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* KPI 3: Pneumatics & Humidity */}
        <div className="nf-panel-interactive rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Pressure &amp; Humidity
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono text-white tracking-tight">
                {fleetStats.activeCount > 0 ? `${fleetStats.avgPressure}` : '--'}
                <span className="text-xs font-medium text-slate-500 ml-1">PSI</span>
              </span>
              <span className="text-xs font-mono font-semibold text-emerald-400">
                {fleetStats.activeCount > 0 ? `${fleetStats.avgHumidity}% RH` : '--'}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-3 flex items-center justify-between">
              <span>Fleet equilibrium</span>
              <span className="text-amber-400/90 font-mono text-[10px]">1Hz sampling</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Sentinel Alarms */}
        <div className="nf-panel-interactive rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Sentinel Alarms
            </span>
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                alerts.length > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                  : 'bg-violet-500/10 text-violet-400 border-violet-500/20'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`text-2xl font-bold font-mono tracking-tight ${
                  alerts.length > 0 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {alerts.length}
              </span>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-violet-500/10 text-violet-300 border border-violet-500/20">
                Zero-Eval
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-3 flex items-center justify-between">
              <span>AST sanitized rules</span>
              <span className="text-violet-400/90 font-medium text-[10px]">Deterministic</span>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Above-the-Fold Grid: Live Telemetry Chart + Alert Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <LiveChart
            dataPoints={dataPoints}
            currentReading={currentReading}
            deviceId={selectedDeviceId}
            devices={devices}
            runningDevices={runningDevices}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
            isOnline={isSelectedOnline}
            threshold={80}
          />
        </div>

        <div className="lg:col-span-1">
          <AlertFeed
            alerts={alerts}
            runningDevices={runningDevices}
            activeDeviceId={selectedDeviceId}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
          />
        </div>
      </div>

      {/* Active Running Equipment Tiles */}
      <RunningMachinesPanel
        runningDevices={runningDevices}
        standbyDevices={standbyDevices}
        capacity={capacity}
        activeDeviceId={selectedDeviceId}
        onSelectDevice={(id) => setSelectedDeviceId(id)}
        onTogglePower={handleTogglePower}
      />

      {/* Full Searchable Equipment Directory */}
      <DeviceList
        devices={devices}
        capacity={capacity}
        capacityError={capacityError}
        onClearError={clearCapacityError}
        activeDeviceId={selectedDeviceId}
        onSelectDevice={(id) => setSelectedDeviceId(id)}
        onTogglePower={handleTogglePower}
      />
    </div>
  );
}
