import React, { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle2, Clock, AlertCircle, Sparkles, BookOpen } from 'lucide-react';
import { api } from '../../services/api';
import { DocumentItem } from '../../types';
import { useNavigate } from 'react-router-dom';

export const DocumentLibrary: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents');
      setDocuments(res.data);
    } catch (e) {
      console.error('Error fetching documents', e);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Only PDF reports are supported.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchDocuments();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload report');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8 animate-fade-in relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ocean-border pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua text-xs font-mono uppercase tracking-widest mb-2.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Document Repository</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
            Groundwater Research & PDF Library
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-1 font-sans">
            Official assessment documents, hydrogeological reports, and research PDFs indexed for RAG retrieval
          </p>
        </div>

        <div>
          <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-ocean-aqua text-ocean-bg hover:bg-ocean-aqua/90 text-xs font-semibold flex items-center gap-2 transition-all shadow-subtle">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Processing PDF...' : 'Upload PDF Report'}</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Documents Grid */}
      {documents.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-ocean-border rounded-2xl bg-ocean-card/30">
          <FileText className="w-12 h-12 text-ink-muted mx-auto mb-3 opacity-40" />
          <h3 className="font-display font-semibold text-base text-ink-primary">No Documents Uploaded Yet</h3>
          <p className="text-xs text-ink-secondary mt-1 max-w-sm mx-auto font-sans">
            Upload Central Ground Water Board assessment reports or state hydrogeology PDFs to enable RAG question-answering and automated summarization.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border hover:border-ocean-aqua/50 transition-all flex flex-col justify-between shadow-card hover:shadow-elevated"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-9 h-9 rounded-xl bg-ocean-surface border border-ocean-aqua/30 flex items-center justify-center text-ocean-aqua shrink-0 shadow-aqua">
                      <FileText className="w-4.5 h-4.5" />
                    </div>
                    <span className="font-display font-semibold text-sm text-ink-primary truncate">
                      {doc.title}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono uppercase font-semibold ${
                      doc.status === 'INDEXED'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : doc.status === 'PROCESSING'
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-red-500/15 text-red-400 border border-red-500/30'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>

                <p className="text-[11px] font-mono text-ink-muted mt-3">
                  {doc.original_filename} • {(doc.file_size_bytes / 1024).toFixed(1)} KB • {doc.chunk_count} RAG chunks
                </p>

                {doc.summary && (
                  <p className="text-xs text-ink-secondary mt-3 line-clamp-3 bg-ocean-surface/60 p-3 rounded-xl border border-ocean-border font-sans leading-relaxed">
                    {doc.summary}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-ocean-border flex items-center justify-between">
                <span className="text-[11px] font-mono text-ink-muted">
                  Indexed {new Date(doc.created_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => navigate('/summarizer')}
                  className="text-xs text-ocean-aqua hover:text-white font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>View Synthesis</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentLibrary;
