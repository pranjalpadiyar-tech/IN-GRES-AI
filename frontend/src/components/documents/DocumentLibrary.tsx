import React, { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle2, Clock, AlertCircle, Sparkles } from 'lucide-react';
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
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-water" />
            <span>Groundwater Document & Report Library</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Official assessment documents, hydrogeological reports, and user-uploaded research PDFs indexed for RAG retrieval
          </p>
        </div>

        <div>
          <label className="cursor-pointer px-4 py-2 rounded-xl bg-water text-background hover:bg-water/90 text-xs font-semibold flex items-center gap-2 transition-all shadow-sm">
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
        <div className="text-center py-16 border border-dashed border-surface-border rounded-2xl bg-surface/50">
          <FileText className="w-10 h-10 text-ink-muted mx-auto mb-3 opacity-50" />
          <h3 className="font-semibold text-sm text-ink-primary">No Documents Uploaded Yet</h3>
          <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
            Upload Central Ground Water Board assessment reports or state hydrogeology PDFs to enable RAG question-answering and automated summarization.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-2xl bg-surface border border-surface-border hover:border-water/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center text-water shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-xs text-ink-primary truncate">
                      {doc.title}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-mono uppercase ${
                      doc.status === 'INDEXED'
                        ? 'bg-status-success/15 text-status-success'
                        : doc.status === 'PROCESSING'
                        ? 'bg-status-warning/15 text-status-warning'
                        : 'bg-status-error/15 text-status-error'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>

                <p className="text-[11px] text-ink-muted mt-2">
                  File: {doc.original_filename} • {(doc.file_size_bytes / 1024).toFixed(1)} KB • {doc.chunk_count} RAG chunks
                </p>

                {doc.summary && (
                  <p className="text-xs text-ink-secondary mt-3 line-clamp-3 bg-surface-elevated/50 p-2.5 rounded-lg border border-surface-border/40">
                    {doc.summary}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-surface-border/60 flex items-center justify-between">
                <span className="text-[10px] text-ink-muted">
                  Indexed on {new Date(doc.created_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => navigate('/summarizer')}
                  className="text-xs text-water hover:underline font-medium flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>View Summary</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
