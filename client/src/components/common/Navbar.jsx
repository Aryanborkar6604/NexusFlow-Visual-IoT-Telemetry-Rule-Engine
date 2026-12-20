import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  GitMerge,
  Bell,
  Flame,
  LogOut,
  PanelLeftOpen,
  PanelLeftClose,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMachines } from '../../context/MachineContext.jsx';
import { alertService } from '../../services/alertService.js';
import { unlockAlertAudio } from '../../utils/alertSound.js';

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isConnected } = useSocket();
  const { user, logout, isAuthenticated } = useAuth();
  const {
    devices,
    runningDevices,
    selectedDeviceId,
    isMenuOpen,
    toggleMenu,
    notifyToast,
    soundEnabled,
    toggleSound,
    isAlertRinging,
    alerts,
  } = useMachines();
  const [spiking, setSpiking] = useState(false);

  const handleTriggerSpike = async () => {
    const target = selectedDeviceId || 'TURBINE_001';
    setSpiking(true);
    await unlockAlertAudio();
    try {
      await alertService.triggerTestSpike(target, 91.5);
      notifyToast({
        title: `Spike Injected on ${target}`,
        message: '91.5°C overheat reading sent to live alert sentinel.',
        type: 'warning',
      });
    } catch (err) {
      console.error('Spike trigger failed:', err);
      notifyToast({
        title: 'Spike Trigger Failed',
        message: err.message || 'Could not contact telemetry server.',
        type: 'error',
      });
    } finally {
      setTimeout(() => setSpiking(false), 900);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || user?.email || 'OP')
    .split(/[\s.@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const navLinks = [
    { to: '/', label: 'Dashboard', icon: Activity },
    { to: '/builder', label: 'Builder', icon: GitMerge },
    { to: '/history', label: 'Alerts', icon: Bell, badge: alerts.length > 0 ? alerts.length : null },
  ];

  return (
    <header className="h-[60px] border-b border-white/[0.065] bg-[#070a10]/80 backdrop-blur-xl sticky top-0 z-50 px-4 sm:px-6 flex items-center">
      <div className="max-w-[1400px] w-full mx-auto flex items-center justify-between gap-3">
        {/* Left: Drawer Trigger + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleMenu}
            aria-expanded={isMenuOpen}
            aria-label="Toggle machines slide menu"
            title={isMenuOpen ? 'Close Machines Control Menu' : 'Open Machines Control Menu'}
            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
              isMenuOpen
                ? 'bg-blue-500/15 text-blue-300 border-blue-500/40'
                : 'bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-white border-white/[0.08]'
            }`}
          >
            {isMenuOpen ? (
              <PanelLeftClose className="w-4 h-4 text-blue-400" />
            ) : (
              <PanelLeftOpen className="w-4 h-4 text-slate-400" />
            )}
            <span className="hidden sm:inline">Fleet</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 tabular-nums">
              {runningDevices.length}/{devices.length}
            </span>
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_-4px_rgba(59,130,246,0.55)] ring-1 ring-white/20 transition-transform group-hover:scale-105">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-[15px] text-white tracking-tight">
                Nexus<span className="text-blue-400">Flow</span>
              </span>
              <span className="hidden xl:inline-block text-[10px] font-mono font-medium uppercase tracking-wider text-slate-500">
                Telemetry
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Segmented Navigation Track */}
        <nav className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white/[0.1] text-white shadow-sm ring-1 ring-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : ''}`} />
                <span className="hidden md:inline">{link.label}</span>
                {link.badge !== null && (
                  <span
                    className={`hidden sm:inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-md text-[10px] font-mono font-semibold tabular-nums ${
                      isActive
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                        : 'bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    {link.badge > 99 ? '99+' : link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Single Source of Controls & Status */}
        <div className="flex items-center gap-2">
          {/* Connection Status Dot */}
          <div
            title={isConnected ? 'Socket.IO real-time stream connected' : 'Reconnecting to telemetry stream'}
            className={`flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full border ${
              isConnected
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isConnected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="hidden sm:inline">{isConnected ? 'LIVE' : 'SYNC'}</span>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Alert beep ON — click to mute' : 'Alert beep muted — click to enable'}
            aria-label={soundEnabled ? 'Mute alert beep sound' : 'Enable alert beep sound'}
            className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all cursor-pointer active:scale-95 ${
              soundEnabled
                ? isAlertRinging
                  ? 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
                  : 'bg-white/[0.03] hover:bg-white/[0.07] text-blue-300 border-white/[0.08]'
                : 'bg-transparent hover:bg-white/[0.05] text-slate-500 hover:text-slate-300 border-white/[0.06]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Canonical Simulate Spike Action */}
          <button
            type="button"
            onClick={handleTriggerSpike}
            disabled={spiking}
            title={`Inject simulated 91.5°C overheat spike on ${selectedDeviceId || 'TURBINE_001'}`}
            className="flex items-center gap-1.5 text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 hover:border-amber-500/40 px-3 py-1.5 rounded-lg font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">{spiking ? 'Injecting…' : 'Simulate Spike'}</span>
          </button>

          {/* User Profile / Sign In */}
          <div className="pl-2 ml-0.5 border-l border-white/[0.08] flex items-center gap-2">
            {isAuthenticated && user ? (
              <>
                <div className="hidden lg:flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 border border-white/10 flex items-center justify-center text-[10px] font-bold text-slate-200">
                    {initials}
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-semibold text-slate-200 truncate max-w-[110px]">
                      {user.name || user.email?.split('@')[0]}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono capitalize">
                      {user.role || 'manager'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out of NexusFlow"
                  aria-label="Sign out"
                  className="flex items-center justify-center w-8 h-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg transition-colors shadow-sm"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
