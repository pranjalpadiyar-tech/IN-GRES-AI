import React, { useState, useEffect } from 'react';
import {
  Users,
  MessageSquare,
  FileText,
  Database,
  Activity,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';

export const AdminOverview: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (e) {
      console.error('Failed to load admin dashboard', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-xs text-ink-muted animate-pulse">Loading dashboard telemetry...</div>;
  }

  const metrics = data?.metrics || {};
  const health = data?.system_health || {};
  const events = data?.recent_administrative_events || [];

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-mono uppercase">Total Users</span>
            <Users className="w-4 h-4 text-water" />
          </div>
          <div className="text-2xl font-bold text-ink-primary mt-2">
            {metrics.total_users || 0}
          </div>
          <p className="text-[10px] text-status-success mt-1">
            {metrics.active_users || 0} active • {metrics.suspended_accounts || 0} suspended
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-mono uppercase">Conversations</span>
            <MessageSquare className="w-4 h-4 text-water" />
          </div>
          <div className="text-2xl font-bold text-ink-primary mt-2">
            {metrics.total_conversations || 0}
          </div>
          <p className="text-[10px] text-ink-muted mt-1">
            {metrics.total_messages || 0} messages exchanged
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-mono uppercase">Indexed Documents</span>
            <FileText className="w-4 h-4 text-water" />
          </div>
          <div className="text-2xl font-bold text-ink-primary mt-2">
            {metrics.indexed_documents || 0}
          </div>
          <p className="text-[10px] text-ink-muted mt-1">
            {health.active_rag_chunks || 0} active RAG knowledge chunks
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-[11px] font-mono uppercase">Groundwater Data</span>
            <Database className="w-4 h-4 text-water" />
          </div>
          <div className="text-2xl font-bold text-ink-primary mt-2">
            {metrics.total_groundwater_records || 0}
          </div>
          <p className="text-[10px] text-status-success mt-1">
            Official CGWB observation stations
          </p>
        </div>
      </div>

      {/* System Health & AI Engine */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-status-success" />
              <span>System & Service Health</span>
            </h3>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-status-success/15 text-status-success">
              {health.status || 'OPERATIONAL'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-elevated border border-surface-border">
              <span className="text-ink-secondary">MongoDB Local / Atlas:</span>
              <span className="font-semibold text-status-success flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Connected & Indexed</span>
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-elevated border border-surface-border">
              <span className="text-ink-secondary">Active AI Provider:</span>
              <span className="font-mono text-water font-semibold">{health.ai_provider}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-elevated border border-surface-border">
              <span className="text-ink-secondary">Configured LLM Model:</span>
              <span className="font-mono text-ink-primary">{health.active_model}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-elevated border border-surface-border">
              <span className="text-ink-secondary">User Feedback Rating:</span>
              <span className="font-semibold text-status-success">
                {metrics.satisfaction_rate_pct}% Positive ({metrics.total_feedback_submissions} ratings)
              </span>
            </div>
          </div>
        </div>

        {/* Recent Admin Activity */}
        <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-3">
          <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-water" />
            <span>Recent Administrative Events</span>
          </h3>

          <div className="space-y-2 text-xs">
            {events.length === 0 ? (
              <p className="text-ink-muted text-[11px] py-4 text-center">No recent security events</p>
            ) : (
              events.slice(0, 5).map((ev: any) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-lg bg-surface-elevated/70 border border-surface-border flex items-center justify-between text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-water">{ev.action}</span>
                    <span className="text-ink-muted">by {ev.user_email}</span>
                  </div>
                  <span className="text-ink-muted text-[10px]">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
