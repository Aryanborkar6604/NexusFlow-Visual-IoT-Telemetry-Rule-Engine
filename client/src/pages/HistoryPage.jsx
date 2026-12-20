import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMachines } from '../context/MachineContext.jsx';
import {
  Flame,
  RefreshCw,
  ExternalLink,
  Search,
  Download,
  Cpu,
  Activity,
  ShieldAlert,
  Clock,
  X,
} from 'lucide-react';

export function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('ALL');
  const { alerts, alertsLoading: loading, refreshAlerts, setSelectedDeviceId, notifyToast } = useMachines();
  const navigate = useNavigate();

  const fetchAlerts = () => refreshAlerts(100);

  const uniqueDevices = useMemo(() => {
    return Array.from(new Set(alerts.map((a) => a.deviceId).filter(Boolean)));
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (deviceFilter !== 'ALL' && a.deviceId !== deviceFilter) return false;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        a.deviceId?.toLowerCase().includes(q) ||
        a.message?.toLowerCase().includes(q) ||
        a.workflowName?.toLowerCase().includes(q) ||
        a.workflowId?.toLowerCase().includes(q)
      );
    });
  }, [alerts, deviceFilter, searchTerm]);

  const stats = useMemo(() => {
    if (alerts.length === 0) {
      return { total: 0, peakTemp: '--', deviceCount: 0, latestTime: '--' };
    }
    const temps = alerts.map((a) => Number(a.value)).filter((n) => !isNaN(n));
    const peak = temps.length > 0 ? `${Math.max(...temps)}°C` : '--';
    const latest = alerts[0]?.createdAt
      ? new Date(alerts[0].createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '--';
    return {
      total: alerts.length,
      peakTemp: peak,
      deviceCount: uniqueDevices.length,
      latestTime: latest,
    };
  }, [alerts, uniqueDevices.length]);

  const handleExportCsv = () => {
    if (filteredAlerts.length === 0) return;
    const header = ['Timestamp', 'Device', 'Workflow', 'Triggered Node', 'Value (°C)', 'Message', 'Status'];
    const rows = filteredAlerts.map((a) => [
      new Date(a.createdAt).toISOString(),
      a.deviceId || '',
      a.workflowName || a.workflowId || '',
      a.triggeredNodeId || '',
      a.value ?? '',
      `"${String(a.message || '').replace(/"/g, '""')}"`,
      a.status || 'fired',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexusflow-alerts-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notifyToast({
      title: 'Audit Log Exported',
      message: `Saved ${filteredAlerts.length} alert record(s) to CSV.`,
      type: 'success',
    });
  };

  const handleInspectMachine = (deviceId) => {
    if (!deviceId) return;
    setSelectedDeviceId(deviceId);
    navigate('/');
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Alert Audit Log
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Timeline of threshold breaches, safety sentinel triggers, and SMS alert dispatches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredAlerts.length === 0}
            className="flex items-center gap-1.5 text-xs bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 px-3.5 py-2 rounded-lg font-semibold border border-white/[0.08] transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={fetchAlerts}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 rounded-lg font-semibold shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Audit KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="nf-panel-interactive rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              Total Logged
            </span>
            <p className="text-2xl font-bold font-mono text-white mt-1.5">{stats.total}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>

        <div className="nf-panel-interactive rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              Peak Value
            </span>
            <p className="text-2xl font-bold font-mono text-rose-400 mt-1.5">{stats.peakTemp}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
        </div>

        <div className="nf-panel-interactive rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              Machines Affected
            </span>
            <p className="text-2xl font-bold font-mono text-sky-400 mt-1.5">{stats.deviceCount}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center">
            <Cpu className="w-4 h-4" />
          </div>
        </div>

        <div className="nf-panel-interactive rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              Latest Trigger
            </span>
            <p className="text-xl font-bold font-mono text-emerald-400 mt-2">{stats.latestTime}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="nf-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search device ID, workflow, or message…"
              className="nf-input w-full rounded-lg pl-8 pr-7 py-1.5 text-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="device-filter" className="text-[11px] text-slate-400 font-medium">
              Device
            </label>
            <select
              id="device-filter"
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value)}
              className="nf-input rounded-lg px-3 py-1.5 text-xs font-mono"
            >
              <option value="ALL">All Machines ({alerts.length})</option>
              {uniqueDevices.map((devId) => (
                <option key={devId} value={devId}>
                  {devId}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto nexus-scrollbar">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.02] text-slate-400 font-medium border-b border-white/[0.06] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Device</th>
                <th className="py-3 px-4">Workflow</th>
                <th className="py-3 px-4">Node</th>
                <th className="py-3 px-4">Value</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] font-mono tabular-nums">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-500 font-sans">
                    {alerts.length === 0
                      ? 'No alert history recorded yet. Use Simulate Spike in the top bar to generate an event.'
                      : 'No alerts match your current search or device filter.'}
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id || alert._id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(alert.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-sky-400">{alert.deviceId}</td>
                    <td className="py-3 px-4 text-slate-300 font-sans">{alert.workflowName || alert.workflowId}</td>
                    <td className="py-3 px-4 text-amber-300/90">{alert.triggeredNodeId}</td>
                    <td className="py-3 px-4">
                      <span className="bg-rose-500/15 text-rose-300 border border-rose-500/25 px-2 py-0.5 rounded-md font-semibold">
                        {alert.value}°C
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-300 max-w-xs truncate" title={alert.message}>
                      {alert.message}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] uppercase font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {alert.status || 'fired'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3 font-sans">
                        <button
                          type="button"
                          onClick={() => handleInspectMachine(alert.deviceId)}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          <Activity className="w-3 h-3" />
                          Graph
                        </button>
                        <Link
                          to="/builder"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors"
                        >
                          Canvas
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
