import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Search, Filter } from 'lucide-react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';

export const AdminAuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filterAction, setFilterAction] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, [filterAction]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 50 };
      if (filterAction) params.action = filterAction;
      const res = await api.get('/admin/audit-logs', { params });
      setLogs(res.data);
    } catch (e) {
      console.error('Failed to load audit logs', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-5xl animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-water" />
            <span>Immutable Administrative Audit Trail</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Security actions, authorization updates, and user activity recorded in MongoDB
          </p>
        </div>

        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Filter by action..."
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-surface border border-surface-border text-ink-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-elevated border-b border-surface-border text-ink-muted font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Initiator Email</th>
                <th className="py-2.5 px-4">Target Resource</th>
                <th className="py-2.5 px-4">IP Address</th>
                <th className="py-2.5 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60 font-mono text-[11px]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-surface-elevated/40">
                  <td className="py-2.5 px-4 font-bold text-water">{l.action}</td>
                  <td className="py-2.5 px-4 text-ink-primary">{l.user_email || 'System'}</td>
                  <td className="py-2.5 px-4 text-ink-secondary">{l.resource_type}</td>
                  <td className="py-2.5 px-4 text-ink-muted">{l.ip_address || '127.0.0.1'}</td>
                  <td className="py-2.5 px-4 text-ink-muted">
                    {new Date(l.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-ink-muted">
                    No audit records match the query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
