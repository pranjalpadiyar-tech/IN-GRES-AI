import React, { useState, useEffect } from 'react';
import { Sliders, Save, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';

export const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState({
    allow_public_signup: true,
    default_user_role: 'USER',
    rate_limit_per_minute: 60,
    session_timeout_days: 7,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/admin/settings');
      if (res.data) setSettings(res.data);
    } catch (e) {
      console.error('Failed to load settings', e);
    }
  };

  const handleSave = async () => {
    try {
      await api.patch('/admin/settings', settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      alert('Failed to save settings');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <Sliders className="w-5 h-5 text-water" />
          <span>System Operation Parameters</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Configure registration policies, rate limits, and authentication session boundaries
        </p>
      </div>

      <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-surface-border">
          <div>
            <span className="font-semibold text-ink-primary">Allow Public Registration</span>
            <p className="text-ink-muted text-[11px]">
              When enabled, citizens and researchers can create standard USER accounts
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.allow_public_signup}
            onChange={(e) => setSettings({ ...settings, allow_public_signup: e.target.checked })}
            className="w-4 h-4 accent-water"
          />
        </div>

        <div className="space-y-1 pb-3 border-b border-surface-border">
          <label className="font-semibold text-ink-primary">Session Expiration Duration (Days)</label>
          <input
            type="number"
            min={1}
            max={30}
            value={settings.session_timeout_days}
            onChange={(e) => setSettings({ ...settings, session_timeout_days: parseInt(e.target.value) || 7 })}
            className="w-full px-3 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-ink-primary">Chat Rate Limit (Requests per minute)</label>
          <input
            type="number"
            min={10}
            max={300}
            value={settings.rate_limit_per_minute}
            onChange={(e) => setSettings({ ...settings, rate_limit_per_minute: parseInt(e.target.value) || 60 })}
            className="w-full px-3 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none"
          />
        </div>

        <div className="pt-2 flex items-center justify-between">
          {saved ? (
            <span className="text-status-success flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>Settings persisted successfully!</span>
            </span>
          ) : <span />}
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-water text-background hover:bg-water/90 font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Configuration</span>
          </button>
        </div>
      </div>
    </div>
  );
};
