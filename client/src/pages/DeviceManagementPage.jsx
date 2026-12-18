
import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient.js';

export function DeviceManagementPage() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    deviceId: '',
    name: '',
    deviceType: '',
    location: '',
    description: '',
  });

  async function fetchDevices() {
    try {
      setLoading(true);
      setError('');

      const response = await apiClient.get('/devices');

      const data = response.data;

      setDevices(
        Array.isArray(data)
          ? data
          : data.devices || data.data?.devices || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load devices.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    try {
      setSaving(true);

      await apiClient.post('/devices', {
        deviceId: formData.deviceId.trim().toUpperCase(),
        name: formData.name.trim(),
        deviceType: formData.deviceType.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
      });

      setSuccess('Device registered successfully!');

      setFormData({
        deviceId: '',
        name: '',
        deviceType: '',
        location: '',
        description: '',
      });

      await fetchDevices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to register device. Please try again.'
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

            {/* Device ID */}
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

            {/* Device Name */}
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

            {/* Device Type */}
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

            {/* Location */}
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

            {/* Description */}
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

          </div>

          {/* Messages */}
          {error && (
            <div className="mt-5 rounded-lg bg-red-950 p-3 text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 rounded-lg bg-green-950 p-3 text-green-300">
              {success}
            </div>
          )}

          {/* Register Button */}
          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-lg bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Registering Device...' : 'Register Device'}
          </button>

        </form>
      </div>

      {/* Device List */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <h2 className="text-xl font-semibold text-white">
            Registered Devices
          </h2>

          <button
            onClick={fetchDevices}
            disabled={loading}
            className="rounded-lg border border-cyan-600 px-5 py-2 text-cyan-400 transition hover:bg-cyan-950 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh Devices'}
          </button>

        </div>

        {loading && (
          <p className="text-slate-400">
            Loading devices...
          </p>
        )}

        {!loading && !error && devices.length === 0 && (
          <p className="rounded-lg bg-slate-800 p-5 text-slate-400">
            No devices registered yet. Add your first device above.
          </p>
        )}

        {!loading && devices.length > 0 && (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[700px] text-left">

              <thead className="border-b border-slate-700 text-sm text-slate-400">
                <tr>
                  <th className="px-4 py-4">Device ID</th>
                  <th className="px-4 py-4">Name</th>
                  <th className="px-4 py-4">Type</th>
                  <th className="px-4 py-4">Location</th>
                  <th className="px-4 py-4">Status</th>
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

                    <td className="px-4 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        device.status === 'online'
                          ? 'bg-green-950 text-green-400'
                          : device.status === 'maintenance'
                          ? 'bg-yellow-950 text-yellow-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {device.status || 'offline'}
                      </span>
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
