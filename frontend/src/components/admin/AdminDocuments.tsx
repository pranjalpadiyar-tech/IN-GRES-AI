import React, { useState, useEffect } from 'react';
import { FolderOpen, FileText, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../../services/api';

export const AdminDocuments: React.FC = () => {
  const [documents, setDocuments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocs();
  }, []);

  const fetchDocs = async () => {
    try {
      const res = await api.get('/admin/documents');
      setDocuments(res.data.documents || []);
      setTotal(res.data.total || 0);
    } catch (e) {
      console.error('Failed to load admin documents', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-5xl animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-water" />
          <span>Platform Document Ingestion Oversight</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Review indexed assessment reports and vector chunks across all user uploads
        </p>
      </div>

      <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-elevated border-b border-surface-border text-ink-muted font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Filename</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Chunks</th>
                <th className="py-3 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60">
              {documents.map((d) => (
                <tr key={d.id} className="hover:bg-surface-elevated/40">
                  <td className="py-3 px-4 font-semibold text-ink-primary">{d.title}</td>
                  <td className="py-3 px-4 text-ink-muted font-mono text-[11px]">{d.original_filename}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                        d.status === 'INDEXED'
                          ? 'bg-status-success/15 text-status-success'
                          : 'bg-status-warning/15 text-status-warning'
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-water">{d.chunk_count}</td>
                  <td className="py-3 px-4 text-ink-muted">
                    {new Date(d.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {documents.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-ink-muted">
                    No documents uploaded yet.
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
