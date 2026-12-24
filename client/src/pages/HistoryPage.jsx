
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { alertService } from '../services/alertService.js';
import { useSocket } from '../context/SocketContext.jsx';
import {
  Bell,
  Flame,
  Clock,
  RefreshCw,
  ExternalLink,
  Search,
  CheckCircle,
  ShieldAlert,
  Activity,
  AlertTriangle,
  Filter,
} from 'lucide-react';

export function HistoryPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Temporary UI-only status changes.
  // Permanent status storage will be added through the backend later.
  const [alertStatuses, setAlertStatuses] = useState({});

  const { socket } = useSocket();

  const fetchAlerts = async () => {
    setLoading(true);

    try {
      const data = await alertService.getAlerts(100);
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load alert history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  // Listen for new alerts in real time.
  useEffect(() => {
    if (!socket) return;

    const handleNew = (alert) => {
      setAlerts((prev) => {
        const alertId = alert.id || alert._id;

        if (
          alertId &&
          prev.some((item) => (item.id || item._id) === alertId)
        ) {
          return prev;
        }

        return [alert, ...prev].slice(0, 100);
      });
    };

    socket.on('alert:new', handleNew);

    return () => {
      socket.off('alert:new', handleNew);
    };
  }, [socket]);

  // Set an alert's status.
  const updateStatus = (alert, newStatus) => {
    const alertId = alert.id || alert._id;

    if (!alertId) {
      console.error('Alert ID is missing.');
      return;
    }

    setAlertStatuses((prev) => ({
      ...prev,
      [alertId]: newStatus,
    }));
  };

  // Get status from temporary state or original alert.
  const getStatus = (alert) => {
    const alertId = alert.id || alert._id;

    return (
      alertStatuses[alertId] ||
      alert.status ||
      'Active'
    );
  };

  // Determine severity using stored severity when available.
  const getSeverity = (alert) => {
    const severity = alert.severity || 'High';

    const normalized = String(severity).toLowerCase();

    if (normalized === 'critical') return 'Critical';
    if (normalized === 'high') return 'High';
    if (normalized === 'medium') return 'Medium';
    if (normalized === 'low') return 'Low';

    return 'High';
  };

  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-950 text-red-300 border-red-800';

      case 'High':
        return 'bg-orange-950 text-orange-300 border-orange-800';

      case 'Medium':
        return 'bg-amber-950 text-amber-300 border-amber-800';

      case 'Low':
        return 'bg-blue-950 text-blue-300 border-blue-800';

      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const getStatusClass = (status) => {
    switch (String(status).toLowerCase()) {
      case 'active':
      case 'fired':
        return 'bg-red-950 text-red-300 border-red-800';

      case 'acknowledged':
        return 'bg-amber-950 text-amber-300 border-amber-800';

      case 'resolved':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';

      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  // Search and filter alerts.
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        String(alert.deviceId || '').toLowerCase().includes(searchText) ||
        String(alert.workflowName || '').toLowerCase().includes(searchText) ||
        String(alert.workflowId || '').toLowerCase().includes(searchText) ||
        String(alert.message || '').toLowerCase().includes(searchText) ||
        String(alert.triggeredNodeId || '').toLowerCase().includes(searchText);

      const matchesSeverity =
        severityFilter === 'all' ||
        getSeverity(alert) === severityFilter;

      const matchesStatus =
        statusFilter === 'all' ||
        String(getStatus(alert)).toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [alerts, search, severityFilter, statusFilter, alertStatuses]);

  const totalAlerts = alerts.length;

  const activeAlerts = alerts.filter((alert) => {
    const status = String(getStatus(alert)).toLowerCase();
    return status === 'active' || status === 'fired';
  }).length;

  const acknowledgedAlerts = alerts.filter(
    (alert) => String(getStatus(alert)).toLowerCase() === 'acknowledged'
  ).length;

  const resolvedAlerts = alerts.filter(
    (alert) => String(getStatus(alert)).toLowerCase() === 'resolved'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-red-400" />

            <h2 className="text-xl font-bold text-white tracking-tight">
              Advanced Alert Management
            </h2>
          </div>

          <p className="text-xs text-slate-400 mt-1">
            Monitor, acknowledge, and manage industrial IoT alerts
          </p>
        </div>

        <button
          onClick={fetchAlerts}
          disabled={loading}
          className="flex items-center gap-2 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-md font-medium border border-slate-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh Alerts
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Total Alerts</p>
            <Bell className="w-5 h-5 text-blue-400" />
          </div>

          <h3 className="text-3xl font-bold text-white mt-3">
            {totalAlerts}
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            Recorded alert events
          </p>
        </div>

        <div className="bg-slate-900 border border-red-900/50 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Active Alerts</p>
            <Flame className="w-5 h-5 text-red-400" />
          </div>

          <h3 className="text-3xl font-bold text-red-400 mt-3">
            {activeAlerts}
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            Require attention
          </p>
        </div>

        <div className="bg-slate-900 border border-amber-900/50 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Acknowledged</p>
            <Clock className="w-5 h-5 text-amber-400" />
          </div>

          <h3 className="text-3xl font-bold text-amber-400 mt-3">
            {acknowledgedAlerts}
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            Reviewed by operator
          </p>
        </div>

        <div className="bg-slate-900 border border-emerald-900/50 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Resolved</p>
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>

          <h3 className="text-3xl font-bold text-emerald-400 mt-3">
            {resolvedAlerts}
          </h3>

          <p className="text-xs text-slate-500 mt-2">
            Marked as resolved
          </p>
        </div>

      </div>

      {/* Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-blue-400" />

          <h3 className="text-sm font-semibold text-white">
            Search and Filter Alerts
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search device, workflow, message..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>

        </div>
      </div>

      {/* Alert Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400" />
              Alert History
            </h3>

            <p className="text-xs text-slate-500 mt-1">
              Showing {filteredAlerts.length} of {totalAlerts} alerts
            </p>
          </div>

          <div className="text-xs text-slate-400">
            <AlertTriangle className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
            Review active alerts
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1000px]">

            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Device</th>
                <th className="py-3 px-4">Workflow</th>
                <th className="py-3 px-4">Triggered Node</th>
                <th className="py-3 px-4">Trigger Value</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60">

              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <Bell className="w-8 h-8 mx-auto mb-3 opacity-40" />

                    <p className="font-medium text-slate-400">
                      No alerts found
                    </p>

                    <p className="text-xs mt-1">
                      Try changing your filters or simulate an anomaly.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => {
                  const severity = getSeverity(alert);
                  const status = getStatus(alert);

                  return (
                    <tr
                      key={alert.id || alert._id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap font-mono">
                        {alert.createdAt
                          ? new Date(alert.createdAt).toLocaleString()
                          : 'Unknown'}
                      </td>

                      <td className="py-3 px-4 font-bold text-blue-400">
                        {alert.deviceId || 'Unknown Device'}
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        {alert.workflowName || alert.workflowId || 'N/A'}
                      </td>

                      <td className="py-3 px-4 text-amber-400 font-mono">
                        {alert.triggeredNodeId || 'N/A'}
                      </td>

                      <td className="py-3 px-4">
                        <span className="bg-red-950 text-red-300 border border-red-800 px-2 py-1 rounded font-bold whitespace-nowrap">
                          {alert.value ?? 'N/A'}
                          {alert.value !== undefined && '°C'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] uppercase font-bold ${getSeverityClass(severity)}`}
                        >
                          <ShieldAlert className="w-3 h-3" />
                          {severity}
                        </span>
                      </td>

                      <td
                        className="py-3 px-4 text-slate-300 max-w-xs truncate"
                        title={alert.message}
                      >
                        {alert.message || 'No message'}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-full border text-[10px] uppercase font-bold whitespace-nowrap ${getStatusClass(status)}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">

                          {String(status).toLowerCase() !== 'acknowledged' &&
                            String(status).toLowerCase() !== 'resolved' && (
                              <button
                                onClick={() => updateStatus(alert, 'Acknowledged')}
                                className="px-2 py-1.5 rounded bg-amber-950 text-amber-300 border border-amber-800 hover:bg-amber-900 transition-colors whitespace-nowrap"
                              >
                                Acknowledge
                              </button>
                            )}

                          {String(status).toLowerCase() !== 'resolved' && (
                            <button
                              onClick={() => updateStatus(alert, 'Resolved')}
                              className="px-2 py-1.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900 transition-colors whitespace-nowrap"
                            >
                              Resolve
                            </button>
                          )}

                          <Link
                            to="/builder"
                            title="Open Workflow Builder"
                            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 hover:underline whitespace-nowrap"
                          >
                            Canvas
                            <ExternalLink className="w-3 h-3" />
                          </Link>

                        </div>
                      </td>

                    </tr>
                  );
                })
              )}

            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
