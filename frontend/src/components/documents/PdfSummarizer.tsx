import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Upload, Sparkles, MessageSquare, CheckCircle2, Droplets, BookOpen } from 'lucide-react';
import { api } from '../../services/api';
import { DocumentItem } from '../../types';
import { useChat } from '../../context/ChatContext';

export const PdfSummarizer: React.FC = () => {
  const navigate = useNavigate();
  const { sendMessage } = useChat();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [summaryData, setSummaryData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await api.get('/documents');
      setDocuments(res.data);
      if (res.data.length > 0) {
        setSelectedDocId(res.data[0].id);
        loadSummary(res.data[0].id);
      }
    } catch (e) {
      console.error('Failed to load documents', e);
    }
  };

  const loadSummary = async (docId: string) => {
    setLoading(true);
    try {
      const res = await api.post(`/documents/${docId}/summarize`);
      setSummaryData(res.data);
    } catch (e) {
      console.error('Failed to summarize document', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDoc = (docId: string) => {
    setSelectedDocId(docId);
    loadSummary(docId);
  };

  const handleAskAboutReport = () => {
    if (!summaryData) return;
    sendMessage(`Based on the report "${summaryData.title}", explain the key hydrogeological threats and recommendations.`);
    navigate('/chat');
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-8 animate-fade-in relative z-10">
      <div className="border-b border-ocean-border pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua text-xs font-mono uppercase tracking-widest mb-2.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Synthesis Engine</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
          Automated Groundwater PDF Summarizer
        </h2>
        <p className="text-xs sm:text-sm text-ink-secondary mt-1 font-sans">
          Extract empirical hydrogeological metrics, aquifer status, and executive summaries from uploaded technical assessments
        </p>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-16 border border-ocean-border rounded-2xl bg-ocean-card/60 p-8">
          <Upload className="w-10 h-10 text-ocean-aqua mx-auto mb-3" />
          <h3 className="font-display font-semibold text-base text-ink-primary">No Reports Available</h3>
          <p className="text-xs text-ink-secondary mt-1 mb-5">
            Upload a groundwater assessment PDF report in the Document Library first.
          </p>
          <button
            onClick={() => navigate('/documents')}
            className="px-5 py-2.5 rounded-xl bg-ocean-aqua text-ocean-bg text-xs font-semibold hover:bg-ocean-aqua/90 transition-all shadow-subtle"
          >
            Go to Document Library
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Document Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-ocean-card/85 p-4 rounded-2xl border border-ocean-border">
            <label className="text-xs font-semibold text-ink-primary flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-ocean-aqua" />
              <span>Select Groundwater Report:</span>
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => handleSelectDoc(e.target.value)}
              className="px-3 py-2 rounded-xl bg-ocean-surface border border-ocean-border text-ink-primary text-xs focus:outline-none focus:border-ocean-aqua/60 max-w-md truncate"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.original_filename})
                </option>
              ))}
            </select>
          </div>

          {/* Summarizer Result */}
          {loading ? (
            <div className="p-12 text-center text-xs text-ink-muted animate-pulse rounded-2xl bg-ocean-card/40 border border-ocean-border">
              Synthesizing hydrogeological metrics and extracting page references...
            </div>
          ) : summaryData ? (
            <div className="space-y-5">
              {/* Executive Summary Card */}
              <div className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-ocean-aqua uppercase font-mono tracking-wider flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Executive Summary</span>
                  </span>
                  <button
                    onClick={handleAskAboutReport}
                    className="px-3.5 py-1.5 rounded-xl bg-ocean-surface border border-ocean-border text-xs text-ink-primary hover:border-ocean-aqua/50 flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-ocean-aqua" />
                    <span>Chat With This Report</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-ink-primary leading-relaxed bg-ocean-surface/60 p-4 rounded-xl border border-ocean-border font-sans">
                  {summaryData.summary}
                </p>
              </div>

              {/* Key Findings */}
              {summaryData.key_findings && summaryData.key_findings.length > 0 && (
                <div className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card">
                  <span className="text-[11px] text-ocean-aqua uppercase font-mono tracking-wider font-bold block mb-3">
                    Key Hydrogeological Findings
                  </span>
                  <ul className="space-y-2.5">
                    {summaryData.key_findings.map((f: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-ink-secondary leading-relaxed font-sans">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Hydrogeological Metrics */}
              {summaryData.metrics && (
                <div className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card">
                  <span className="text-[11px] text-ocean-aqua uppercase font-mono tracking-wider font-bold block mb-4">
                    Extracted Quantitative Telemetry
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {Object.entries(summaryData.metrics).map(([key, val]) => (
                      <div key={key} className="p-3 rounded-xl bg-ocean-surface/60 border border-ocean-border">
                        <span className="text-[10px] text-ink-muted uppercase font-mono truncate block">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="font-display font-bold text-sm text-ink-primary mt-1 block">
                          {String(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default PdfSummarizer;
