
import React, { useState } from 'react';
import {
  Link,
  useSearchParams,
  useNavigate,
} from 'react-router-dom';

import { apiClient } from '../services/apiClient.js';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      setError(
        'Invalid reset link. Please request a new password reset email.'
      );
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setError('Password must be between 8 and 128 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      const response = await apiClient.post(
        '/auth/reset-password',
        {
          token,
          password,
        }
      );

      setMessage(
        response.data.message ||
        'Password reset successfully.'
      );

      setPassword('');
      setConfirmPassword('');

      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2000);

    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 text-slate-100">

      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-8 shadow-xl">

        <h1 className="text-3xl font-bold text-center mb-3">
          NexusFlow
        </h1>

        <h2 className="text-xl font-semibold text-center mb-3">
          Reset Password
        </h2>

        <p className="text-slate-400 text-center mb-6">
          Enter your new password below.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block mb-2 text-sm">
              New Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              minLength={8}
              maxLength={128}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block mb-2 text-sm">
              Confirm Password
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              minLength={8}
              maxLength={128}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>

        </form>

        {message && (
          <p className="mt-4 text-center text-green-400">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 text-center text-red-400">
            {error}
          </p>
        )}

        <p className="mt-6 text-center text-sm text-slate-400">
          Remember your password?{' '}
          <Link
            to="/login"
            className="text-blue-400 hover:underline"
          >
            Back to Login
          </Link>
        </p>

      </div>
    </div>
  );
}
