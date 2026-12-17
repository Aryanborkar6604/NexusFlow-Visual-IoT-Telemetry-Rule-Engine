
import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient.js';

export function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);

  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function loadProfile() {
    try {
      setLoading(true);
      setError('');

      const response = await apiClient.get('/auth/profile');

      const user =
        response.data.user ||
        response.data.profile ||
        response.data;

      setProfile(user);
      setName(user.name || '');
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to load profile. Please login again.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleUpdateProfile(e) {
    e.preventDefault();

    if (savingProfile) return;

    try {
      setSavingProfile(true);
      setMessage('');
      setError('');

      const response = await apiClient.put('/auth/profile', {
        name,
      });

      const updatedUser =
        response.data.user ||
        response.data.profile ||
        response.data;

      setProfile((previous) => ({
        ...previous,
        ...updatedUser,
        name: updatedUser.name || name,
      }));

      setMessage(
        response.data.message ||
        'Profile updated successfully!'
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to update profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();

    if (changingPassword) return;

    setMessage('');
    setError('');

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError('Password must be between 8 and 128 characters.');
      return;
    }

    try {
      setChangingPassword(true);

      const response = await apiClient.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setMessage(
        response.data.message ||
        'Password changed successfully. Please login again.'
      );

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to change password.'
      );
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-300">
        Loading your profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 text-center text-red-400">
        {error || 'Profile could not be loaded.'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="mx-auto max-w-3xl space-y-6">

        <div>
          <h1 className="text-3xl font-bold text-white">
            My Profile
          </h1>

          <p className="mt-2 text-slate-400">
            Manage your NexusFlow account information and security.
          </p>
        </div>

        {message && (
          <div className="rounded-lg border border-green-700 bg-green-900/30 p-4 text-green-300">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-700 bg-red-900/30 p-4 text-red-300">
            {error}
          </div>
        )}

        {/* Account Information */}
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold text-white">
            Account Information
          </h2>

          <div className="space-y-4 text-slate-300">
            <div>
              <p className="text-sm text-slate-500">Email</p>
              <p>{profile.email || 'Not available'}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Role</p>
              <p>{profile.role || 'Not available'}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Factory ID</p>
              <p>{profile.factoryId || 'Not available'}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Email Verification</p>
              <p className={profile.emailVerified ? 'text-green-400' : 'text-yellow-400'}>
                {profile.emailVerified ? 'Verified' : 'Not Verified'}
              </p>
            </div>
          </div>
        </div>

        {/* Update Profile */}
        <form
          onSubmit={handleUpdateProfile}
          className="rounded-xl border border-slate-700 bg-slate-900 p-6"
        >
          <h2 className="mb-5 text-xl font-semibold text-white">
            Update Profile
          </h2>

          <label className="mb-2 block text-sm text-slate-300">
            Full Name
          </label>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="mb-5 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-xl border border-slate-700 bg-slate-900 p-6"
        >
          <h2 className="mb-5 text-xl font-semibold text-white">
            Change Password
          </h2>

          <label className="mb-2 block text-sm text-slate-300">
            Current Password
          </label>

          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
          />

          <label className="mb-2 block text-sm text-slate-300">
            New Password
          </label>

          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            maxLength={128}
            className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
          />

          <label className="mb-2 block text-sm text-slate-300">
            Confirm New Password
          </label>

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            maxLength={128}
            className="mb-5 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={changingPassword}
            className="rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {changingPassword ? 'Updating...' : 'Change Password'}
          </button>
        </form>

      </div>
    </div>
  );
}

export default ProfilePage;
