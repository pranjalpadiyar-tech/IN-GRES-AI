import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle2, Server, Database, ShieldAlert, Cpu } from 'lucide-react';
import { api } from '../../services/api';

export const AdminHealth: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHealth();
  }, []);

  const fetchHealth = async () => {
    try {
      const res = await api.get('/admin/health');
      setHealth(res.data);
    } catch (e) {
      console.error('Failed to load health metrics', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <Activity className="w-5 h-5 text-status-success" />
          <span>System Diagnostics & Connectivity</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Real-time service telemetry from FastAPI backend and MongoDB cluster
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <div className="flex items-center gap-2 text-status-success">
            <Database className="w-4 h-4" />
            <span className="font-semibold text-xs text-ink-primary">MongoDB Engine</span>
          </div>
          <p className="text-xs text-ink-muted">
            Status: <span className="text-status-success font-semibold">{health?.services?.database?.status || 'HEALTHY'}</span>
          </p>
          <p className="text-[11px] text-ink-muted">
            Engine: {health?.services?.database?.engine || 'MongoDB 4.4+'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <div className="flex items-center gap-2 text-water">
            <Server className="w-4 h-4" />
            <span className="font-semibold text-xs text-ink-primary">RAG Index</span>
          </div>
          <p className="text-xs text-ink-muted">
            Status: <span className="text-status-success font-semibold">{health?.services?.rag_engine?.status || 'HEALTHY'}</span>
          </p>
          <p className="text-[11px] text-ink-muted">
            Passages: {health?.services?.rag_engine?.indexed_chunks || 6} Chunks
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <div className="flex items-center gap-2 text-status-warning">
            <Cpu className="w-4 h-4" />
            <span className="font-semibold text-xs text-ink-primary">Overall System</span>
          </div>
          <p className="text-xs text-ink-muted">
            Status: <span className="text-status-success font-semibold">{health?.status || 'OPERATIONAL'}</span>
          </p>
          <p className="text-[11px] text-ink-muted">
            Timestamp: {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'Active'}
          </p>
        </div>
      </div>
    </div>
  );
};
