import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Settings as SettingsIcon,
  Shield,
  KeyRound,
  Laptop,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { INDIAN_LANGUAGES } from '../i18n';
import { TopNav } from '../components/layout/TopNav';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshUser, logout } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferred_language || 'en');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [profileSaved, setProfileSaved] = useState(false);

  // Password Change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sessions
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/users/me/sessions');
      setSessions(res.data);
    } catch (e) {
      console.error('Failed to load active sessions', e);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/users/me', {
        name: name.trim(),
        preferred_language: preferredLanguage,
        organization: organization.trim(),
      });
      await refreshUser();
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err: any) {
      alert('Failed to update profile');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully! Please re-login.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPasswordMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to change password. Verify your current password.',
      });
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await api.delete(`/users/me/sessions/${sessionId}`);
      await fetchSessions();
    } catch (e) {
      console.error('Failed to revoke session', e);
    }
  };

  const handleLogoutAll = async () => {
    if (confirm('Are you sure you want to log out of all active devices?')) {
      await api.post('/auth/logout-all');
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-background text-ink-primary flex flex-col">
      <TopNav />

      <main className="flex-1 max-w-4xl mx-auto w-full p-4 sm:p-6 space-y-6 animate-fade-in">
        <div className="flex items-center justify-between border-b border-surface-border pb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/chat')}
              className="p-1.5 rounded-lg bg-surface border border-surface-border text-ink-muted hover:text-ink-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="text-xl font-bold text-ink-primary tracking-tight">Account & Preferences</h2>
          </div>

          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-xl bg-status-error/15 text-status-error hover:bg-status-error/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Profile Details Card */}
        <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-4">
          <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-water" />
            <span>Personal Information</span>
          </h3>

          <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-ink-muted mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-ink-primary focus:outline-none focus:border-water/50"
                />
              </div>

              <div>
                <label className="block text-ink-muted mb-1">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated/40 border border-surface-border text-ink-muted cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-ink-muted mb-1">Preferred Language</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-ink-primary focus:outline-none focus:border-water/50"
                >
                  {INDIAN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-ink-muted mb-1">Organization / Department</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-ink-primary focus:outline-none focus:border-water/50"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {profileSaved ? (
                <span className="text-status-success flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profile saved successfully!</span>
                </span>
              ) : <span />}
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-white hover:bg-primary-dark font-semibold text-xs shadow-subtle transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>

        {/* Password Security Card */}
        <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-4">
          <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-water" />
            <span>Password & Security</span>
          </h3>

          {passwordMsg && (
            <div
              className={`p-3 rounded-xl border text-xs ${
                passwordMsg.type === 'success'
                  ? 'bg-status-success/15 border-status-success/30 text-status-success'
                  : 'bg-status-error/15 border-status-error/30 text-status-error'
              }`}
            >
              {passwordMsg.text}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3 text-xs max-w-md">
            <div>
              <label className="block text-ink-muted mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-ink-primary focus:outline-none focus:border-water/50"
              />
            </div>

            <div>
              <label className="block text-ink-muted mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-surface-border text-ink-primary focus:outline-none focus:border-water/50"
              />
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-surface-elevated border border-surface-border hover:border-water/40 font-semibold text-xs text-ink-primary transition-colors"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Active Browser Sessions */}
        <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider flex items-center gap-2">
              <Laptop className="w-4 h-4 text-water" />
              <span>Active Refresh Sessions</span>
            </h3>

            <button
              onClick={handleLogoutAll}
              className="text-xs text-status-error hover:underline font-medium"
            >
              Revoke All Devices
            </button>
          </div>

          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-surface-elevated/70 border border-surface-border flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-ink-primary">{s.user_agent}</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    IP: {s.ip_address} • Logged in on {new Date(s.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => handleRevokeSession(s.id)}
                  className="p-1.5 rounded hover:bg-status-error/15 text-ink-muted hover:text-status-error transition-colors"
                  title="Revoke session"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
