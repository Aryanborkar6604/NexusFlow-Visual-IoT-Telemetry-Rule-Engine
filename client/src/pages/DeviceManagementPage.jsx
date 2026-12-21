
import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient.js';
import { Pencil, Trash2, X, Save, RefreshCw } from 'lucide-react';

export function DeviceManagementPage() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingDeviceId, setEditingDeviceId] = useState(null);

  const [formData, setFormData] = useState({
    deviceId: '',
    name: '',
    deviceType: '',
    location: '',
    description: '',
    temperatureThreshold: '80',
    pressureThreshold: '120',
    humidityThreshold: '80',
  });

  const [editForm, setEditForm] = useState({
    name: '',
    deviceType: '',
    location: '',
    description: '',
    temperatureThreshold: '80',
    pressureThreshold: '120',
    humidityThreshold: '80',
  });

  // Fetch all devices
  async function fetchDevices() {
    try {
      setLoading(true);

      const response = await apiClient.get('/devices');
      const data = response.data;

      setDevices(
        Array.isArray(data)
          ? data
          : data.devices || data.data?.devices || []
      );
    } catch (err) {
      console.error('Fetch devices error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load devices.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Handle registration form changes
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Register a device
  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    try {
      setSaving(true);

      const deviceData = {
        deviceId: formData.deviceId.trim().toUpperCase(),
        name: formData.name.trim(),
        deviceType: formData.deviceType.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
        temperatureThreshold: Number(formData.temperatureThreshold),
        pressureThreshold: Number(formData.pressureThreshold),
        humidityThreshold: Number(formData.humidityThreshold),
      };

      const response = await apiClient.post(
        '/devices',
        deviceData
      );

      setSuccess(
        response.data?.message ||
        'Device registered successfully!'
      );

      setFormData({
        deviceId: '',
        name: '',
        deviceType: '',
        location: '',
        description: '',
        temperatureThreshold: '80',
        pressureThreshold: '120',
        humidityThreshold: '80',
      });

      await fetchDevices();
    } catch (err) {
      console.error('Device registration error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to register device.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Start editing a device
  function handleEdit(device) {
    setError('');
    setSuccess('');

    setEditingDeviceId(device.deviceId);

    setEditForm({
      name: device.name || '',
      deviceType: device.deviceType || '',
      location: device.location || '',
      description: device.description || '',
      temperatureThreshold: String(device.temperatureThreshold ?? 80),
      pressureThreshold: String(device.pressureThreshold ?? 120),
      humidityThreshold: String(device.humidityThreshold ?? 80),
    });
  }

  // Handle edit form changes
  function handleEditChange(event) {
    const { name, value } = event.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Cancel editing
  function handleCancelEdit() {
    setEditingDeviceId(null);

    setEditForm({
      name: '',
      deviceType: '',
      location: '',
      description: '',
      temperatureThreshold: '80',
      pressureThreshold: '120',
      humidityThreshold: '80',
    });

    setError('');
  }

  // Save device changes
  async function handleUpdate(event) {
    event.preventDefault();

    if (!editingDeviceId) return;

    setError('');
    setSuccess('');

    try {
      setSaving(true);

      const response = await apiClient.put(
        `/devices/${encodeURIComponent(editingDeviceId)}`,
        {
          name: editForm.name.trim(),
          deviceType: editForm.deviceType.trim(),
          location: editForm.location.trim(),
          description: editForm.description.trim(),
          temperatureThreshold: Number(editForm.temperatureThreshold),
          pressureThreshold: Number(editForm.pressureThreshold),
          humidityThreshold: Number(editForm.humidityThreshold),
        }
      );

      setSuccess(
        response.data?.message ||
        'Device updated successfully!'
      );

      setEditingDeviceId(null);

      await fetchDevices();
    } catch (err) {
      console.error('Update device error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to update device.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete a device
  async function handleDelete(device) {
    const confirmed = window.confirm(
      `Are you sure you want to delete device "${device.deviceId}"?`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      setSaving(true);

      const response = await apiClient.delete(
        `/devices/${encodeURIComponent(device.deviceId)}`
      );

      setSuccess(
        response.data?.message ||
        'Device deleted successfully!'
      );

      if (editingDeviceId === device.deviceId) {
        setEditingDeviceId(null);
      }

      await fetchDevices();
    } catch (err) {
      console.error('Delete device error:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to delete device.'
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    fetchDevices();
  }, []);

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none focus:border-cyan-500';

  const labelClass =
    'mb-2 block text-sm font-medium text-slate-300';

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-8">

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">
          Device Management
        </h1>

        <p className="mt-2 text-slate-400">
          Monitor and manage your factory IoT devices.
        </p>
      </div>

      {/* Registration Form */}
      <div className="mb-10 rounded-xl border border-slate-800 bg-slate-900 p-6">

        <h2 className="mb-6 text-xl font-semibold text-cyan-400">
          Register New Device
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>
              <label className={labelClass}>
                Device ID *
              </label>

              <input
                type="text"
                name="deviceId"
                value={formData.deviceId}
                onChange={handleChange}
                placeholder="TURBINE_005"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Device Name *
              </label>

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Industrial Turbine"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Device Type *
              </label>

              <select
                name="deviceType"
                value={formData.deviceType}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="">Select Device Type</option>
                <option value="Turbine">Turbine</option>
                <option value="Pump">Pump</option>
                <option value="Boiler">Boiler</option>
                <option value="Conveyor">Conveyor</option>
                <option value="Sensor">Sensor</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Factory Location
              </label>

              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Factory Unit 1"
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter device details..."
                rows="3"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Temperature Alert Threshold (°C)</label>
              <input
                type="number"
                name="temperatureThreshold"
                value={formData.temperatureThreshold}
                onChange={handleChange}
                min="0"
                step="any"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Pressure Alert Threshold (bar)</label>
              <input
                type="number"
                name="pressureThreshold"
                value={formData.pressureThreshold}
                onChange={handleChange}
                min="0"
                step="any"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Humidity Alert Threshold (%)</label>
              <input
                type="number"
                name="humidityThreshold"
                value={formData.humidityThreshold}
                onChange={handleChange}
                min="0"
                max="100"
                step="any"
                className={inputClass}
                required
              />
            </div>

          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-lg bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
          >
            {saving ? 'Processing...' : 'Register Device'}
          </button>
        </form>
      </div>

      {/* Edit Device Form */}
      {editingDeviceId && (
        <div className="mb-10 rounded-xl border border-blue-800 bg-slate-900 p-6">

          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-blue-400">
              Edit Device: {editingDeviceId}
            </h2>

            <button
              type="button"
              onClick={handleCancelEdit}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              title="Cancel editing"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleUpdate}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <div>
                <label className={labelClass}>
                  Device Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Device Type *
                </label>

                <select
                  name="deviceType"
                  value={editForm.deviceType}
                  onChange={handleEditChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select Device Type</option>
                  <option value="Turbine">Turbine</option>
                  <option value="Pump">Pump</option>
                  <option value="Boiler">Boiler</option>
                  <option value="Conveyor">Conveyor</option>
                  <option value="Sensor">Sensor</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Factory Location
                </label>

                <input
                  type="text"
                  name="location"
                  value={editForm.location}
                  onChange={handleEditChange}
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  rows="3"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Temperature Alert Threshold (°C)</label>
                <input
                  type="number"
                  name="temperatureThreshold"
                  value={editForm.temperatureThreshold}
                  onChange={handleEditChange}
                  min="0"
                  step="any"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Pressure Alert Threshold (bar)</label>
                <input
                  type="number"
                  name="pressureThreshold"
                  value={editForm.pressureThreshold}
                  onChange={handleEditChange}
                  min="0"
                  step="any"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Humidity Alert Threshold (%)</label>
                <input
                  type="number"
                  name="humidityThreshold"
                  value={editForm.humidityThreshold}
                  onChange={handleEditChange}
                  min="0"
                  max="100"
                  step="any"
                  className={inputClass}
                  required
                />
              </div>

            </div>

            <div className="mt-6 flex flex-wrap gap-3">

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg border border-slate-700 px-6 py-3 font-semibold text-slate-300 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>

            </div>
          </form>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-800 bg-red-950 p-3 text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-lg border border-green-800 bg-green-950 p-3 text-green-300">
          {success}
        </div>
      )}

      {/* Registered Devices */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <h2 className="text-xl font-semibold text-white">
            Registered Devices
          </h2>

          <button
            type="button"
            onClick={fetchDevices}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-cyan-600 px-5 py-2 text-cyan-400 hover:bg-cyan-950 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            {loading ? 'Refreshing...' : 'Refresh Devices'}
          </button>

        </div>

        {loading && (
          <p className="text-slate-400">
            Loading devices...
          </p>
        )}

        {!loading && devices.length === 0 && (
          <p className="rounded-lg bg-slate-800 p-5 text-slate-400">
            No devices registered yet. Add your first device above.
          </p>
        )}

        {!loading && devices.length > 0 && (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[900px] text-left">

              <thead className="border-b border-slate-700 text-sm text-slate-400">
                <tr>
                  <th className="px-4 py-4">Device ID</th>
                  <th className="px-4 py-4">Name</th>
                  <th className="px-4 py-4">Type</th>
                  <th className="px-4 py-4">Location</th>
                  <th className="px-4 py-4">Temp Limit</th>
                  <th className="px-4 py-4">Pressure Limit</th>
                  <th className="px-4 py-4">Humidity Limit</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {devices.map((device) => (
                  <tr
                    key={device._id || device.deviceId}
                    className="border-b border-slate-800 hover:bg-slate-800"
                  >
                    <td className="px-4 py-4 font-medium text-cyan-400">
                      {device.deviceId}
                    </td>

                    <td className="px-4 py-4">
                      {device.name}
                    </td>

                    <td className="px-4 py-4">
                      {device.deviceType}
                    </td>

                    <td className="px-4 py-4">
                      {device.location || 'Not specified'}
                    </td>

                    <td className="px-4 py-4 text-orange-300">
                      {device.temperatureThreshold ?? 80} °C
                    </td>

                    <td className="px-4 py-4 text-blue-300">
                      {device.pressureThreshold ?? 120} bar
                    </td>

                    <td className="px-4 py-4 text-cyan-300">
                      {device.humidityThreshold ?? 80}%
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          device.status === 'online'
                            ? 'bg-green-950 text-green-400'
                            : device.status === 'maintenance'
                            ? 'bg-yellow-950 text-yellow-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {device.status || 'offline'}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">

                        <button
                          type="button"
                          onClick={() => handleEdit(device)}
                          disabled={saving}
                          title="Edit device"
                          className="rounded-lg border border-blue-700 p-2 text-blue-400 hover:bg-blue-950 disabled:opacity-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(device)}
                          disabled={saving}
                          title="Delete device"
                          className="rounded-lg border border-red-700 p-2 text-red-400 hover:bg-red-950 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>
    </div>
  );
}

export default DeviceManagementPage;
