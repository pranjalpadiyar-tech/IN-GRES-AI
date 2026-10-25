import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Upload, Sparkles, MessageSquare, CheckCircle2, Droplets } from 'lucide-react';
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
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="border-b border-surface-border pb-4">
        <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
          <FileCheck className="w-5 h-5 text-water" />
          <span>Automated Groundwater PDF Summarizer</span>
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          Extract empirical hydrogeological metrics, aquifer status, and executive summaries from uploaded technical assessments
        </p>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-12 border border-surface-border rounded-2xl bg-surface p-6">
          <Upload className="w-8 h-8 text-water mx-auto mb-3" />
          <h3 className="font-semibold text-sm text-ink-primary">No Reports Available</h3>
          <p className="text-xs text-ink-muted mt-1 mb-4">
            Upload a groundwater assessment PDF report in the Document Library first.
          </p>
          <button
            onClick={() => navigate('/documents')}
            className="px-4 py-2 rounded-xl bg-water text-background text-xs font-semibold hover:bg-water/90 transition-colors"
          >
            Go to Document Library
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Document Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-3.5 rounded-2xl border border-surface-border">
            <label className="text-xs font-semibold text-ink-primary flex items-center gap-2">
              <span>Select Groundwater Report:</span>
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => handleSelectDoc(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none focus:border-water/40 max-w-md truncate"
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
            <div className="p-8 text-center text-xs text-ink-muted animate-pulse">
              Synthesizing hydrogeological metrics and extracting page references...
            </div>
          ) : summaryData ? (
            <div className="space-y-4">
              {/* Executive Summary Card */}
              <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-water uppercase font-mono tracking-wider flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Executive Summary</span>
                  </span>
                  <button
                    onClick={handleAskAboutReport}
                    className="px-3 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-xs text-ink-primary hover:border-water/40 flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-water" />
                    <span>Chat With This Report</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-ink-primary leading-relaxed bg-surface-elevated/40 p-3.5 rounded-xl border border-surface-border/40">
                  {summaryData.summary}
                </p>
              </div>

              {/* Key Findings */}
              {summaryData.key_findings && summaryData.key_findings.length > 0 && (
                <div className="p-5 rounded-2xl bg-surface border border-surface-border space-y-3">
                  <h3 className="font-semibold text-xs text-ink-primary uppercase font-mono tracking-wider">
                    Key Empirical Findings
                  </h3>
                  <div className="space-y-2">
                    {summaryData.key_findings.map((finding: string, i: number) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-ink-primary">
                        <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                        <span>{finding}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Quantitative Metrics */}
              {summaryData.groundwater_metrics_mentioned && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-surface border border-surface-border">
                    <span className="text-[10px] text-ink-muted uppercase font-mono">
                      Extracted Volumetric Figures
                    </span>
                    <p className="text-xs text-ink-primary mt-1 font-mono">
                      {summaryData.groundwater_metrics_mentioned.bcm_estimates?.length > 0
                        ? summaryData.groundwater_metrics_mentioned.bcm_estimates.join(', ') + ' BCM'
                        : 'No explicit BCM mentions'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-surface border border-surface-border">
                    <span className="text-[10px] text-ink-muted uppercase font-mono">
                      Water Level Depths (mbgl)
                    </span>
                    <p className="text-xs text-water mt-1 font-mono">
                      {summaryData.groundwater_metrics_mentioned.depth_mbgl_estimates?.length > 0
                        ? summaryData.groundwater_metrics_mentioned.depth_mbgl_estimates.join(', ') + ' mbgl'
                        : 'No direct mbgl mentions'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-surface border border-surface-border">
                    <span className="text-[10px] text-ink-muted uppercase font-mono">
                      Percentage Benchmarks
                    </span>
                    <p className="text-xs text-status-warning mt-1 font-mono">
                      {summaryData.groundwater_metrics_mentioned.percentage_indicators?.length > 0
                        ? summaryData.groundwater_metrics_mentioned.percentage_indicators.join('%, ') + '%'
                        : 'No percentages'}
                    </p>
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
