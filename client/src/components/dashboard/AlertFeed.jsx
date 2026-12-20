import React, { useState } from 'react';
import { BellRing, ShieldAlert, Clock, Activity, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMachines } from '../../context/MachineContext.jsx';

export function AlertFeed({ alerts = [], runningDevices = [], activeDeviceId, onSelectDevice }) {
  const [activeTab, setActiveTab] = useState('alerts'); // Default to real alerts (running units are shown below)
  const { isAlertRinging } = useMachines();

  return (
    <div
      className={`nf-panel rounded-2xl p-4 flex flex-col lg:h-[494px] transition-all duration-300 ${
        isAlertRinging ? 'border-rose-500/60 ring-1 ring-rose-500/30' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06] gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BellRing
            className={`w-4 h-4 shrink-0 ${
              isAlertRinging ? 'text-rose-400 animate-bounce' : alerts.length > 0 ? 'text-rose-400' : 'text-slate-400'
            }`}
          />
          <h2 className="text-sm font-semibold text-white tracking-tight truncate">
            Event Feed
          </h2>
          {alerts.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/25 tabular-nums">
              {alerts.length}
            </span>
          )}
        </div>
        <Link
          to="/history"
          className="text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap"
        >
          View log &rarr;
        </Link>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 gap-1 nf-well p-1 rounded-xl mb-3 text-xs font-medium">
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all cursor-pointer tabular-nums ${
            activeTab === 'alerts'
              ? 'bg-white/[0.1] text-white font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span>Alerts ({alerts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('running')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all cursor-pointer tabular-nums ${
            activeTab === 'running'
              ? 'bg-white/[0.1] text-white font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span>Active ({runningDevices.length})</span>
        </button>
      </div>

      {/* Scrollable Feed */}
      <div className="space-y-2 flex-1 overflow-y-auto nexus-scrollbar max-h-[380px] lg:max-h-none pr-1">
        {activeTab === 'alerts' ? (
          alerts.length === 0 ? (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4">
              <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-slate-500 mb-3">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-300">No threshold breaches</p>
              <p className="text-[11px] text-slate-500 mt-1 max-w-[210px]">
                Use &ldquo;Simulate Spike&rdquo; in the top bar to test overheat detection.
              </p>
            </div>
          ) : (
            alerts.slice(0, 15).map((alert) => {
              const time = new Date(alert.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

              return (
                <div
                  key={alert.id || alert._id}
                  onClick={() => onSelectDevice && alert.deviceId && onSelectDevice(alert.deviceId)}
                  className="p-3 rounded-xl border border-white/[0.06] border-l-2 border-l-rose-500 bg-rose-500/[0.04] hover:bg-rose-500/[0.08] text-xs transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono font-semibold text-rose-300 text-[11px] truncate">
                      {alert.deviceId}
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {time}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-snug">{alert.message}</p>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-500 truncate max-w-[165px]">
                      {alert.workflowName || alert.workflowId}
                    </span>
                    <span className="bg-rose-500/15 text-rose-300 border border-rose-500/25 px-1.5 py-0.5 rounded-md font-semibold tabular-nums">
                      {alert.value}°C
                    </span>
                  </div>
                </div>
              );
            })
          )
        ) : runningDevices.length === 0 ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4">
            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-slate-500 mb-3">
              <Activity className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-300">No machines running</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Power on a machine to inspect its live readings here.
            </p>
          </div>
        ) : (
          runningDevices.map((device) => {
            const reading = device.lastReading || {};
            const isSelected = device.deviceId === activeDeviceId;
            const isOverheat = reading.temperature > 80;
            return (
              <div
                key={device.deviceId}
                onClick={() => onSelectDevice && onSelectDevice(device.deviceId)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-500/45 bg-blue-500/[0.08]'
                    : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isOverheat ? 'bg-rose-400' : 'bg-emerald-400'
                      }`}
                    />
                    <span className="font-semibold text-xs text-white truncate">{device.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0 ml-1">
                    {device.deviceId}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums font-mono">
                  <div className="nf-well py-1.5 rounded-lg">
                    <span className="text-[9px] text-slate-500 block">TEMP</span>
                    <span className={`text-[11px] font-semibold ${isOverheat ? 'text-rose-400' : 'text-sky-300'}`}>
                      {reading.temperature !== undefined ? `${reading.temperature}°C` : '--'}
                    </span>
                  </div>
                  <div className="nf-well py-1.5 rounded-lg">
                    <span className="text-[9px] text-slate-500 block">PRESS</span>
                    <span className="text-[11px] font-semibold text-amber-300">
                      {reading.pressure !== undefined ? `${reading.pressure}` : '--'}
                    </span>
                  </div>
                  <div className="nf-well py-1.5 rounded-lg">
                    <span className="text-[9px] text-slate-500 block">RH</span>
                    <span className="text-[11px] font-semibold text-emerald-300">
                      {reading.humidity !== undefined ? `${reading.humidity}%` : '--'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
