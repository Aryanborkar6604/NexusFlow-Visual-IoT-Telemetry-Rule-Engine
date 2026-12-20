import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Lock,
  Mail,
  User,
  Shield,
  ArrowRight,
  Eye,
  EyeOff,
  Zap,
  Cpu,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('manager@nexusflow.io');
  const [password, setPassword] = useState('demo1234');
  const [role, setRole] = useState('manager');
  const [factoryId, setFactoryId] = useState('FACTORY_01');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: 'Too short', color: 'bg-slate-700' };
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 10) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
    if (score <= 3) return { score: 2, label: 'Medium', color: 'bg-amber-500' };
    return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role, factoryId });
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = (demoRole) => {
    setError(null);
    if (demoRole === 'manager') {
      setEmail('manager@nexusflow.io');
      setPassword('demo1234');
    } else if (demoRole === 'engineer') {
      setEmail('engineer@nexusflow.io');
      setPassword('demo1234');
    } else if (demoRole === 'admin') {
      setEmail('admin@nexusflow.io');
      setPassword('demo1234');
    }
  };

  return (
    <div className="min-h-screen bg-[#070a10] text-slate-100 flex items-center justify-center p-4 lg:p-8 relative overflow-hidden">
      {/* Subtle Ambient Backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(148,163,184,0.09)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[480px] h-[480px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[420px] h-[420px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Split Card */}
      <div className="w-full max-w-5xl nf-panel rounded-3xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden relative z-10 border-white/[0.08]">
        {/* Left Showcase Panel */}
        <div className="lg:col-span-5 p-8 lg:p-10 bg-gradient-to-br from-[#0e1525] via-[#0b101b] to-blue-950/30 border-b lg:border-b-0 lg:border-r border-white/[0.06] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_24px_-4px_rgba(59,130,246,0.55)] ring-1 ring-white/20">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">
                  Nexus<span className="text-blue-400">Flow</span>
                </h1>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  IoT Telemetry Console
                </p>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white tracking-tight leading-snug mb-3">
              Real-time stream orchestration for smart factories.
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-7">
              Compose visual automation rules, smooth noisy sensor data, and dispatch instant safety alerts without writing pipeline code.
            </p>

            <div className="space-y-2.5 mb-8">
              <div className="flex items-center gap-3 p-3 rounded-xl nf-well">
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Reactive RxJS Pipeline</div>
                  <div className="text-[11px] text-slate-500">Zero-eval DAG stream compiler</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl nf-well">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">7 Industrial Units Connected</div>
                  <div className="text-[11px] text-slate-500">Turbine, Pump, Boiler, Arm, Compressor</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl nf-well">
                <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">MongoDB Atlas Time-Series</div>
                  <div className="text-[11px] text-slate-500">Micro-batched persistence + in-memory fallback</div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex items-center gap-2 text-[11px] text-slate-500">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Tenant-isolated rooms · JWT authentication</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-center">
          {/* Segmented Mode Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 nf-well rounded-xl mb-6 max-w-xs mx-auto w-full">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white/[0.1] text-white ring-1 ring-white/[0.08]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white/[0.1] text-white ring-1 ring-white/[0.08]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mb-6 text-center">
            <h3 className="text-xl font-bold text-white tracking-tight">
              {mode === 'login' ? 'Welcome back' : 'Create operator account'}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'login'
                ? 'Sign in to access live sensor streams and the rule builder'
                : 'Provision access to your factory telemetry cluster'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="nf-input w-full rounded-xl pl-10 pr-4 py-2.5 text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@factory.com"
                  className="nf-input w-full rounded-xl pl-10 pr-4 py-2.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="nf-input w-full rounded-xl pl-10 pr-10 py-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2 text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === 'register' && password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">Password strength</span>
                    <span className="font-semibold text-slate-300">{strength.label}</span>
                  </div>
                  <div className="h-1 w-full bg-white/[0.06] rounded-full overflow-hidden flex gap-1">
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 1 ? strength.color : 'bg-transparent'}`} />
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 2 ? strength.color : 'bg-transparent'}`} />
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 3 ? strength.color : 'bg-transparent'}`} />
                  </div>
                </div>
              )}
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Factory Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="nf-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="manager">Factory Manager</option>
                    <option value="viewer">Plant Engineer</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Factory Plant</label>
                  <select
                    value={factoryId}
                    onChange={(e) => setFactoryId(e.target.value)}
                    className="nf-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="FACTORY_01">FACTORY_01 (Main Plant)</option>
                    <option value="FACTORY_02">FACTORY_02 (Auxiliary Hub)</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold transition-all shadow-lg shadow-blue-600/20 active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span>Processing…</span>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In' : 'Create Operator Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 pt-5 border-t border-white/[0.06]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Demo Profiles
                </span>
                <span className="text-[10px] text-blue-400/80 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Quick Fill
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'manager', label: 'Manager', sub: 'FACTORY_01', match: 'manager@nexusflow.io' },
                  { id: 'engineer', label: 'Engineer', sub: 'Read-Only', match: 'engineer@nexusflow.io' },
                  { id: 'admin', label: 'Admin', sub: 'Full Access', match: 'admin@nexusflow.io' },
                ].map((profile) => {
                  const active = email === profile.match;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => handleQuickDemoLogin(profile.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-500/10 border-blue-500/35'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.06]'
                      }`}
                    >
                      <span className={`block text-[11px] font-semibold ${active ? 'text-blue-300' : 'text-white'}`}>
                        {profile.label}
                      </span>
                      <span className="block text-[10px] text-slate-500 font-mono mt-0.5">
                        {profile.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
