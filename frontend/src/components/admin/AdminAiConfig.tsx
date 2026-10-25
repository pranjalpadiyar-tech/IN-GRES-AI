import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, CheckCircle2, RefreshCw, Cpu } from 'lucide-react';
import { api } from '../../services/api';

export const AdminAiConfig: React.FC = () => {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await api.get('/admin/ai/config');
      setConfig(res.data);
    } catch (e) {
      console.error('Failed to load AI config', e);
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.post('/admin/ai/test-connection');
      setTestResult(res.data);
    } catch (err: any) {
      setTestResult({
        status: 'FAILED',
        message: err.response?.data?.detail || 'Connection test failed',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="text-xs text-ink-muted animate-pulse">Loading AI engine telemetry...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <Bot className="w-5 h-5 text-water" />
          <span>AI & RAG Engine Configuration</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Inspect large language model provider routing, embedding pipelines, and semantic retrieval status
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <span className="text-[10px] text-ink-muted uppercase font-mono">Active Provider</span>
          <p className="text-sm font-bold text-ink-primary font-mono">{config?.active_provider}</p>
          <span className="text-[11px] text-ink-muted">
            {config?.gemini_api_configured ? 'Official Google Gemini Cloud Enabled' : 'Grounded Scientific RAG Mode Active'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <span className="text-[10px] text-ink-muted uppercase font-mono">LLM Model Identifier</span>
          <p className="text-sm font-bold text-water font-mono">{config?.active_model}</p>
          <span className="text-[11px] text-ink-muted">Configurable via backend/.env</span>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <span className="text-[10px] text-ink-muted uppercase font-mono">Vector Search Backend</span>
          <p className="text-sm font-bold text-ink-primary font-mono">{config?.vector_search_backend}</p>
          <span className="text-[11px] text-ink-muted">
            {config?.indexed_knowledge_chunks} indexed passages with source citation alignment
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-surface border border-surface-border space-y-2">
          <span className="text-[10px] text-ink-muted uppercase font-mono">Streaming Generation</span>
          <p className="text-sm font-bold text-status-success font-mono">
            {config?.supports_streaming ? 'ENABLED (Server-Sent Events)' : 'DISABLED'}
          </p>
          <span className="text-[11px] text-ink-muted">Real-time token dispatch active</span>
        </div>
      </div>

      {/* Test Connection Button & Result */}
      <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-xs text-ink-primary">Live RAG End-to-End Diagnostic</h3>
            <p className="text-[11px] text-ink-muted">
              Sends an automated test inquiry to verify retrieval and grounded answer synthesis
            </p>
          </div>
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="px-3 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-xs text-ink-primary hover:border-water/40 transition-colors flex items-center gap-1.5"
          >
            {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-water" /> : <Sparkles className="w-3.5 h-3.5 text-water" />}
            <span>{testing ? 'Testing...' : 'Test Connection'}</span>
          </button>
        </div>

        {testResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs mt-3 space-y-1 ${
              testResult.status === 'SUCCESS'
                ? 'bg-status-success/10 border-status-success/30 text-ink-primary'
                : 'bg-status-error/10 border-status-error/30 text-status-error'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-status-success" />
              <span>{testResult.message}</span>
            </div>
            {testResult.sample_answer_preview && (
              <p className="text-[11px] text-ink-secondary italic pt-1">
                "{testResult.sample_answer_preview}"
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
