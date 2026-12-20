import React, { useState, useMemo } from 'react';
import {
  Cpu,
  Power,
  Thermometer,
  Gauge,
  Droplets,
  AlertTriangle,
  Search,
  X,
} from 'lucide-react';
import { getMachineIcon } from '../../utils/machineIcons.js';

export function DeviceList({
  devices = [],
  capacity = { activeCount: 0, maxCapacity: 4, loadPercent: 0 },
  capacityError = null,
  onClearError,
  activeDeviceId,
  onSelectDevice,
  onTogglePower,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'running' | 'standby' | 'overheat'

  const onlineCount = devices.filter((d) => d.status === 'online').length;
  const maxCapacity = capacity?.maxCapacity || 4;
  const isAtCapacity = onlineCount >= maxCapacity;

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.deviceId.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterMode === 'running') return d.status === 'online';
      if (filterMode === 'standby') return d.status !== 'online';
      if (filterMode === 'overheat') return d.status === 'online' && Number(d.lastReading?.temperature || 0) > 80;
      return true;
    });
  }, [devices, searchTerm, filterMode]);

  return (
    <div className="nf-panel rounded-2xl p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Fleet Directory</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {onlineCount} of {devices.length} units powered on
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, ID, type…"
              className="nf-input rounded-lg pl-8 pr-7 py-1.5 text-xs w-52 sm:w-60"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 nf-well p-1 rounded-xl text-[11px] font-medium tabular-nums">
            {[
              { id: 'all', label: `All (${devices.length})` },
              { id: 'running', label: `Running (${onlineCount})` },
              { id: 'standby', label: `Standby (${devices.length - onlineCount})` },
              {
                id: 'overheat',
                label: `Alerts (${devices.filter((d) => d.status === 'online' && Number(d.lastReading?.temperature || 0) > 80).length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white/[0.1] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span
            className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border tabular-nums ${
              isAtCapacity
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                : 'bg-white/[0.03] text-slate-300 border-white/[0.07]'
            }`}
          >
            {onlineCount}/{maxCapacity} load
          </span>
        </div>
      </div>

      {capacityError && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            {capacityError}
          </span>
          {onClearError && (
            <button
              type="button"
              onClick={onClearError}
              className="text-amber-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Uniform-Height Equipment Grid */}
      {filteredDevices.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 rounded-xl border border-dashed border-white/[0.08]">
          No machines match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredDevices.map((device) => {
            const isSelected = device.deviceId === activeDeviceId;
            const isOnline = device.status === 'online';
            const reading = device.lastReading || {};
            const Icon = getMachineIcon(device.type);
            const temp = Number(reading.temperature ?? 0);
            const isOverheat = isOnline && temp > 80;

            return (
              <div
                key={device.deviceId}
                onClick={() => onSelectDevice && onSelectDevice(device.deviceId)}
                className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3 group ${
                  isSelected
                    ? 'border-blue-500/50 bg-blue-500/[0.06] ring-1 ring-blue-500/20'
                    : isOnline
                    ? 'border-white/[0.065] bg-[#080c14]/75 hover:border-white/[0.13]'
                    : 'border-white/[0.045] bg-white/[0.015] hover:border-white/[0.1]'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isOverheat
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                          : isOnline
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-white/[0.03] text-slate-500 border-white/[0.06]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-xs text-white truncate group-hover:text-blue-200 transition-colors">
                        {device.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 mt-0.5">
                        <span className="text-slate-400">{device.deviceId}</span>
                        <span>·</span>
                        <span className="capitalize">{device.type}</span>
                      </div>
                    </div>
                  </div>

                  {/* Power Toggle */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePower && onTogglePower(device.deviceId);
                    }}
                    title={isOnline ? 'Stop machine' : 'Start machine'}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer shrink-0 ${
                      isOnline
                        ? 'bg-white/[0.03] hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border-white/[0.08] hover:border-rose-500/30'
                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    <Power className={`w-3 h-3 ${isOnline ? 'text-rose-400' : 'text-emerald-400'}`} />
                    <span>{isOnline ? 'Stop' : 'Start'}</span>
                  </button>
                </div>

                {/* Uniform Readout Footer */}
                {isOnline ? (
                  <div className="grid grid-cols-3 gap-2 tabular-nums font-mono">
                    <div className="nf-well rounded-lg px-2.5 py-2">
                      <span className="flex items-center gap-1 text-[9px] text-slate-500 uppercase">
                        <Thermometer className={`w-3 h-3 ${isOverheat ? 'text-rose-400' : 'text-sky-400'}`} />
                        Temp
                      </span>
                      <span className={`text-xs font-semibold mt-0.5 block ${isOverheat ? 'text-rose-400' : 'text-sky-300'}`}>
                        {reading.temperature !== undefined ? `${reading.temperature}°C` : '--'}
                      </span>
                    </div>
                    <div className="nf-well rounded-lg px-2.5 py-2">
                      <span className="flex items-center gap-1 text-[9px] text-slate-500 uppercase">
                        <Gauge className="w-3 h-3 text-amber-400" />
                        Press
                      </span>
                      <span className="text-xs font-semibold text-amber-300 mt-0.5 block">
                        {reading.pressure !== undefined ? `${reading.pressure}` : '--'}
                        <span className="text-[9px] text-slate-500 ml-0.5">PSI</span>
                      </span>
                    </div>
                    <div className="nf-well rounded-lg px-2.5 py-2">
                      <span className="flex items-center gap-1 text-[9px] text-slate-500 uppercase">
                        <Droplets className="w-3 h-3 text-emerald-400" />
                        RH
                      </span>
                      <span className="text-xs font-semibold text-emerald-300 mt-0.5 block">
                        {reading.humidity !== undefined ? `${reading.humidity}%` : '--'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="nf-well rounded-lg px-3 py-2 flex items-center justify-between text-[11px] font-mono">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                      Standby
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      Ambient {reading.temperature !== undefined ? `${reading.temperature}°C` : '24°C'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
