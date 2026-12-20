import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronsLeft,
  ChevronRight,
  Cpu,
  Pin,
  PinOff,
  Search,
  X,
  Thermometer,
  Gauge,
  Droplets,
  Power,
  Loader2,
  PlaySquare,
  Square,
  SlidersHorizontal,
} from 'lucide-react';
import { useMachines } from '../../context/MachineContext.jsx';
import { getMachineIcon } from '../../utils/machineIcons.js';

export function MachineSlideMenu() {
  const {
    devices,
    runningDevices,
    capacity,
    selectedDeviceId,
    setSelectedDeviceId,
    togglingMap,
    togglePower,
    bulkTogglePower,
    isMenuOpen,
    openMenu,
    closeMenu,
    isMenuPinned,
    toggleMenuPin,
  } = useMachines();

  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'on' | 'off'
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMenuOpen && !isMenuPinned) {
        closeMenu();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isMenuPinned, closeMenu]);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.deviceId.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterMode === 'on') return d.status === 'online';
      if (filterMode === 'off') return d.status !== 'online';
      return true;
    });
  }, [devices, searchTerm, filterMode]);

  const handleSelectMachine = (deviceId) => {
    setSelectedDeviceId(deviceId);
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  const isBulkBusy = !!togglingMap.__bulk__;
  const onlineCount = runningDevices.length;
  const offlineCount = Math.max(0, devices.length - onlineCount);
  const nominalMax = capacity?.maxCapacity || 4;
  const isHighLoad = onlineCount > nominalMax;

  return (
    <>
      {/* Subtle Edge Drawer Handle */}
      <button
        type="button"
        onClick={openMenu}
        aria-label="Open machines slide menu"
        title="Open Machines ON/OFF drawer"
        className={`fixed left-0 top-1/2 -translate-y-1/2 z-40 flex items-center pl-1.5 pr-2 py-3 rounded-r-xl bg-[#0c111d]/90 hover:bg-slate-800/95 border border-l-0 border-white/[0.08] hover:border-blue-500/40 shadow-2xl shadow-black/60 backdrop-blur-md text-slate-300 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:pl-2.5 cursor-pointer group ${
          isMenuOpen ? '-translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
        }`}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400 group-hover:text-blue-300 transition-colors" />
            {onlineCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
            )}
          </div>
          <span
            className="text-[10px] font-mono font-semibold tracking-widest uppercase text-slate-400 group-hover:text-white"
            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
          >
            FLEET {onlineCount}/{devices.length}
          </span>
          <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
        </div>
      </button>

      {/* Backdrop */}
      <div
        onClick={closeMenu}
        aria-hidden="true"
        className={`fixed inset-0 top-[60px] z-30 bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          isMenuOpen
            ? isMenuPinned
              ? 'lg:hidden opacity-100'
              : 'opacity-100'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Slide Drawer */}
      <aside
        aria-label="Machines Control Slide Menu"
        className={`fixed top-[60px] bottom-0 left-0 z-40 w-[332px] sm:w-[352px] bg-[#0b101b]/95 backdrop-blur-2xl border-r border-white/[0.07] shadow-2xl shadow-black/80 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white tracking-tight truncate">
                Fleet Control
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                <span className="text-emerald-400 font-semibold tabular-nums">{onlineCount} running</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-500 tabular-nums">{offlineCount} standby</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleMenuPin}
              title={isMenuPinned ? 'Unpin drawer (overlay mode)' : 'Pin drawer side-by-side'}
              className={`hidden lg:flex items-center justify-center w-7 h-7 rounded-lg border transition-colors cursor-pointer ${
                isMenuPinned
                  ? 'bg-blue-500/15 text-blue-300 border-blue-500/35'
                  : 'bg-white/[0.03] text-slate-400 hover:text-white border-white/[0.07]'
              }`}
            >
              {isMenuPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={closeMenu}
              title="Close drawer"
              aria-label="Close machines menu bar"
              className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-slate-400 hover:text-white border border-white/[0.07] transition-colors cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Capacity + Search + Filter */}
        <div className="px-4 py-3 border-b border-white/[0.06] space-y-2.5 shrink-0">
          <div>
            <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
              <span className="text-slate-500 uppercase tracking-wider">Server Load</span>
              <span className={`font-semibold tabular-nums ${isHighLoad ? 'text-amber-400' : 'text-emerald-400'}`}>
                {onlineCount}/{nominalMax} nominal ({capacity.loadPercent}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isHighLoad
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                }`}
                style={{ width: `${Math.min(100, capacity.loadPercent)}%` }}
              />
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter machines…"
              className="nf-input w-full rounded-lg pl-8 pr-7 py-1.5 text-xs"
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

          <div className="grid grid-cols-3 gap-1 nf-well p-1 rounded-lg text-[11px] font-medium">
            {[
              { id: 'all', label: `All (${devices.length})` },
              { id: 'on', label: `ON (${onlineCount})` },
              { id: 'off', label: `OFF (${offlineCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`py-1 rounded-md transition-all cursor-pointer tabular-nums ${
                  filterMode === tab.id
                    ? 'bg-white/[0.1] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Machine Rows */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 nexus-scrollbar">
          {filteredDevices.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No machines match &ldquo;{searchTerm || filterMode}&rdquo;.
            </div>
          ) : (
            filteredDevices.map((device) => {
              const isOnline = device.status === 'online';
              const isSelected = device.deviceId === selectedDeviceId;
              const isBusy = !!togglingMap[device.deviceId] || isBulkBusy;
              const reading = device.lastReading || {};
              const temp = Number(reading.temperature ?? 24);
              const isOverheat = isOnline && temp > 80;
              const Icon = getMachineIcon(device.type);

              return (
                <div
                  key={device.deviceId}
                  onClick={() => handleSelectMachine(device.deviceId)}
                  className={`group rounded-xl border p-3 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-blue-500/50 bg-blue-500/[0.08] ring-1 ring-blue-500/20'
                      : isOnline
                      ? 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.13] hover:bg-white/[0.04]'
                      : 'border-white/[0.04] bg-transparent opacity-75 hover:opacity-100 hover:border-white/[0.09]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          isOverheat
                            ? 'bg-red-500/10 text-red-400 border-red-500/25'
                            : isOnline
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-white/[0.03] text-slate-500 border-white/[0.06]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isOverheat
                                ? 'bg-red-400 animate-pulse'
                                : isOnline
                                ? 'bg-emerald-400'
                                : 'bg-slate-600'
                            }`}
                          />
                          <h3 className="text-xs font-semibold text-white truncate group-hover:text-blue-300 transition-colors">
                            {device.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 mt-0.5">
                          <span className="text-slate-400">{device.deviceId}</span>
                          <span>·</span>
                          <span className="capitalize">{device.type}</span>
                        </div>
                      </div>
                    </div>

                    {/* Sliding Toggle Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOnline}
                      aria-label={`Turn ${isOnline ? 'OFF' : 'ON'} ${device.name}`}
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePower(device.deviceId);
                      }}
                      className={`relative inline-flex items-center w-[58px] h-6 rounded-full border transition-all duration-200 ease-out shrink-0 cursor-pointer active:scale-95 disabled:opacity-60 ${
                        isOnline
                          ? 'bg-emerald-500/90 hover:bg-emerald-500 border-emerald-400/50'
                          : 'bg-slate-800 hover:bg-slate-700 border-white/10'
                      }`}
                    >
                      <span
                        className={`absolute left-2 text-[9px] font-bold font-mono tracking-tight transition-opacity ${
                          isOnline ? 'opacity-100 text-white' : 'opacity-0'
                        }`}
                      >
                        ON
                      </span>
                      <span
                        className={`absolute right-1.5 text-[9px] font-semibold font-mono tracking-tight transition-opacity ${
                          isOnline ? 'opacity-0' : 'opacity-100 text-slate-400'
                        }`}
                      >
                        OFF
                      </span>
                      <span
                        className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOnline ? 'translate-x-[36px]' : 'translate-x-1'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-2.5 h-2.5 text-slate-700 animate-spin" />
                        ) : (
                          <Power
                            className={`w-2.5 h-2.5 ${isOnline ? 'text-emerald-600' : 'text-slate-500'}`}
                          />
                        )}
                      </span>
                    </button>
                  </div>

                  {/* Sensor Readout Strip */}
                  <div className="mt-2.5 pt-2 border-t border-white/[0.05] flex items-center justify-between text-[11px] font-mono tabular-nums">
                    {isOnline ? (
                      <>
                        <span className={`flex items-center gap-1 font-semibold ${isOverheat ? 'text-red-400' : 'text-sky-300'}`}>
                          <Thermometer className="w-3 h-3" />
                          {reading.temperature !== undefined ? `${reading.temperature}°C` : '--'}
                        </span>
                        <span className="flex items-center gap-1 text-amber-300/90 font-medium">
                          <Gauge className="w-3 h-3" />
                          {reading.pressure !== undefined ? `${reading.pressure} PSI` : '--'}
                        </span>
                        <span className="flex items-center gap-1 text-emerald-300/90 font-medium">
                          <Droplets className="w-3 h-3" />
                          {reading.humidity !== undefined ? `${reading.humidity}%` : '--'}
                        </span>
                      </>
                    ) : (
                      <div className="w-full flex items-center justify-between text-[10px] text-slate-500">
                        <span>Standby</span>
                        <span>Ambient {reading.temperature ?? 24}°C</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 py-3 border-t border-white/[0.06] bg-[#070a10]/80 flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isBulkBusy || onlineCount === devices.length}
            onClick={() => bulkTogglePower('start_all')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <PlaySquare className="w-3.5 h-3.5" />
            <span>All ON</span>
          </button>

          <button
            type="button"
            disabled={isBulkBusy || onlineCount === 0}
            onClick={() => bulkTogglePower('stop_all')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-white/[0.03] hover:bg-red-500/15 text-slate-300 hover:text-red-300 border border-white/[0.08] hover:border-red-500/30 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Square className="w-3.5 h-3.5 text-red-400" />
            <span>All OFF</span>
          </button>
        </div>
      </aside>
    </>
  );
}
