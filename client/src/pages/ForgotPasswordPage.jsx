
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient.js';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');
    setLoading(true);

    try {
      const response = await apiClient.post(
        '/auth/forgot-password',
        { email }
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to process your request. Please try again.'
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
          Forgot Password?
        </h2>

        <p className="text-slate-400 text-center mb-6">
          Enter your registered email address.
          We will send you a password reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block mb-2 text-sm">
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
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
          <Link to="/login" className="text-blue-400 hover:underline">
            Back to Login
          </Link>
        </p>

      </div>
    </div>
  );
}
