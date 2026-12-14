
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../services/apiClient.js';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState('waiting');
  const [message, setMessage] = useState('');

  const handleVerify = async () => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing. Please open the latest verification email.');
      return;
    }

    try {
      setStatus('loading');

      const response = await apiClient.get(
        `/auth/verify-email/${encodeURIComponent(token)}`
      );

      setStatus('success');
      setMessage(response.data.message || 'Your email has been verified successfully.');
    } catch (error) {
      setStatus('error');
      setMessage(
        error.response?.data?.error ||
        'Verification failed. The link may be invalid or expired.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 text-slate-100">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-8 text-center shadow-xl">
        <h1 className="mb-6 text-3xl font-bold">NexusFlow</h1>

        {status === 'waiting' && (
          <>
            <h2 className="mb-3 text-xl font-semibold">
              Verify Your Email
            </h2>
            <p className="mb-6 text-slate-300">
              Click below to verify your NexusFlow account.
            </p>
            <button
              onClick={handleVerify}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
            >
              Verify Email
            </button>
          </>
        )}

        {status === 'loading' && (
          <p className="text-blue-400">Verifying your email...</p>
        )}

        {status === 'success' && (
          <>
            <h2 className="mb-3 text-xl font-semibold text-green-400">
              Email Verified!
            </h2>
            <p className="mb-6 text-slate-300">{message}</p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
            >
              Go to Login
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <h2 className="mb-3 text-xl font-semibold text-red-400">
              Verification Failed
            </h2>
            <p className="mb-6 text-slate-300">{message}</p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
            >
              Go to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
