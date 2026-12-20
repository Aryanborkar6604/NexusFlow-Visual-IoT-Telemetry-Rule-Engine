import React from 'react';
import {
  Activity,
  Thermometer,
  Gauge,
  Droplets,
  Power,
  Clock,
  Radio,
  Plus,
} from 'lucide-react';
import { getMachineIcon } from '../../utils/machineIcons.js';

export function RunningMachinesPanel({
  runningDevices = [],
  standbyDevices = [],
  capacity = { activeCount: 0, maxCapacity: 4, loadPercent: 0, status: 'idle' },
  activeDeviceId,
  onSelectDevice,
  onTogglePower,
}) {
  const isAtCapacity = capacity.activeCount >= capacity.maxCapacity;

  return (
    <div className="nf-panel rounded-2xl p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white tracking-tight">
                Active Equipment
              </h2>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 tabular-nums">
                {runningDevices.length} streaming
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a unit to focus its live chart above.
            </p>
          </div>
        </div>

        {/* Compact Server Load Meter */}
        <div className="flex items-center gap-3 nf-well rounded-xl px-3.5 py-2 min-w-[200px]">
          <div className="flex-1">
            <div className="flex items-center justify-between text-[10px] font-mono mb-1">
              <span className="text-slate-500 uppercase tracking-wider">Load</span>
              <span className={`font-semibold tabular-nums ${isAtCapacity ? 'text-amber-400' : 'text-emerald-400'}`}>
                {capacity.activeCount}/{capacity.maxCapacity} ({capacity.loadPercent}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isAtCapacity
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                }`}
                style={{ width: `${Math.min(100, capacity.loadPercent)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      {runningDevices.length === 0 ? (
        <div className="py-10 text-center rounded-xl border border-dashed border-white/[0.09] nf-well">
          <Activity className="w-6 h-6 text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-300">All units are in standby</p>
          <p className="text-xs text-slate-500 mt-1">
            Start a machine below or click Start All above to stream live telemetry.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {runningDevices.map((device) => {
            const reading = device.lastReading || {};
            const isSelected = device.deviceId === activeDeviceId;
            const Icon = getMachineIcon(device.type);
            const temp = Number(reading.temperature ?? 0);
            const isOverheat = temp > 80;
            const isWarm = temp >= 70 && temp <= 80;
            const lastTime = reading.timestamp
              ? new Date(reading.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : 'Live';

            return (
              <div
                key={device.deviceId}
                onClick={() => onSelectDevice && onSelectDevice(device.deviceId)}
                className={`rounded-xl border p-4 transition-all duration-200 cursor-pointer relative overflow-hidden group ${
                  isSelected
                    ? 'border-blue-500/50 bg-blue-500/[0.06] ring-1 ring-blue-500/20'
                    : isOverheat
                    ? 'border-rose-500/35 bg-rose-500/[0.04] hover:border-rose-500/55'
                    : 'border-white/[0.065] bg-[#080c14]/75 hover:border-white/[0.14]'
                }`}
              >
                {/* Top Status Hairline */}
                <div
                  className={`absolute top-0 inset-x-0 h-[2px] ${
                    isOverheat
                      ? 'bg-gradient-to-r from-transparent via-rose-500 to-transparent'
                      : isSelected
                      ? 'bg-gradient-to-r from-transparent via-blue-500 to-transparent'
                      : 'bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent'
                  }`}
                />

                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isOverheat
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                          : isSelected
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/25'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-white truncate group-hover:text-blue-200 transition-colors">
                        {device.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-mono text-slate-400">{device.deviceId}</span>
                        <span
                          className={`text-[9px] font-mono font-semibold uppercase px-1.5 py-[1px] rounded ${
                            isOverheat
                              ? 'bg-rose-500/15 text-rose-300'
                              : isWarm
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}
                        >
                          {isOverheat ? 'HOT' : isWarm ? 'WARM' : 'OK'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePower && onTogglePower(device.deviceId);
                    }}
                    title="Stop machine"
                    className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.03] hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-white/[0.06] hover:border-rose-500/30 transition-colors cursor-pointer shrink-0"
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Readouts */}
                <div className="tabular-nums space-y-2">
                  <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Thermometer className={`w-3.5 h-3.5 ${isOverheat ? 'text-rose-400' : 'text-sky-400'}`} />
                      Temp
                    </span>
                    <span
                      className={`text-base font-bold font-mono ${
                        isOverheat ? 'text-rose-400' : 'text-sky-300'
                      }`}
                    >
                      {reading.temperature !== undefined ? `${reading.temperature}°C` : '--'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="nf-well rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                      <Gauge className="w-3 h-3 text-amber-400/90" />
                      <span className="font-semibold text-amber-300">
                        {reading.pressure !== undefined ? `${reading.pressure} PSI` : '--'}
                      </span>
                    </div>
                    <div className="nf-well rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                      <Droplets className="w-3 h-3 text-emerald-400/90" />
                      <span className="font-semibold text-emerald-300">
                        {reading.humidity !== undefined ? `${reading.humidity}%` : '--'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.05] flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span className="flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {lastTime}
                  </span>
                  <span className={isSelected ? 'text-blue-400 font-semibold' : 'group-hover:text-slate-300'}>
                    {isSelected ? 'Focused' : 'Focus →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Standby Quick-Start Bar */}
      {standbyDevices && standbyDevices.length > 0 && (
        <div className="mt-4 pt-3.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-[11px] font-medium text-slate-500">
            Standby ({standbyDevices.length}):
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {standbyDevices.map((d) => {
              const Icon = getMachineIcon(d.type);
              return (
                <button
                  key={d.deviceId}
                  type="button"
                  onClick={() => onTogglePower && onTogglePower(d.deviceId)}
                  title={`Start ${d.name} (${d.deviceId})`}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white/[0.03] hover:bg-emerald-500/15 text-slate-300 hover:text-emerald-300 border border-white/[0.07] hover:border-emerald-500/30 transition-all cursor-pointer active:scale-95"
                >
                  <Plus className="w-3 h-3 text-emerald-400" />
                  <Icon className="w-3 h-3 text-slate-400" />
                  <span>{d.name.split('#')[0].replace('Main ', '').trim()}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
