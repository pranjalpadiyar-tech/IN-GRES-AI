import React, { useState, useEffect } from 'react';
import { Database, Upload, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { api } from '../../services/api';

export const AdminDatasets: React.FC = () => {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showImportModal, setShowImportModal] = useState(false);
  const [datasetName, setDatasetName] = useState('');
  const [rawJson, setRawJson] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const fetchDatasets = async () => {
    try {
      const res = await api.get('/admin/datasets');
      setDatasets(res.data);
    } catch (e) {
      console.error('Failed to load datasets', e);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!datasetName.trim() || !rawJson.trim()) {
      alert('Please provide a dataset name and valid JSON records array.');
      return;
    }

    try {
      const records = JSON.parse(rawJson);
      if (!Array.isArray(records)) {
        alert('Input must be a JSON array of records.');
        return;
      }

      setImporting(true);
      await api.post('/admin/datasets/import', {
        name: datasetName.trim(),
        records,
      });

      alert(`Successfully imported ${records.length} records!`);
      setShowImportModal(false);
      setDatasetName('');
      setRawJson('');
      await fetchDatasets();
    } catch (err: any) {
      alert(err.message || 'Invalid JSON format');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-water" />
            <span>Groundwater Datasets & Synchronization</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Central repository of official IN-GRES and CGWB observation registries
          </p>
        </div>

        <button
          onClick={() => setShowImportModal(true)}
          className="px-4 py-2 rounded-xl bg-water text-background hover:bg-water/90 text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" />
          <span>Import Custom Dataset</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {datasets.map((d) => (
          <div key={d.id} className="p-4 rounded-2xl bg-surface border border-surface-border space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-xs text-ink-primary">{d.name}</h3>
                <p className="text-[11px] text-ink-muted">{d.source_agency}</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-status-success/15 text-status-success">
                {d.status || 'ACTIVE'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-elevated flex items-center justify-between text-xs">
              <span className="text-ink-secondary">Records Ingested:</span>
              <span className="font-mono font-bold text-water">{d.records_count} stations</span>
            </div>
          </div>
        ))}
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-surface-border rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 animate-fade-in">
            <h3 className="font-semibold text-sm text-ink-primary">Import Groundwater Records</h3>
            <div>
              <label className="text-xs text-ink-muted">Dataset Name / Agency</label>
              <input
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                placeholder="e.g. Malwa Basin Additional Wells 2024"
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-ink-muted">JSON Records Array</label>
              <textarea
                rows={6}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='[{"station_code": "CGWB-EX01", "station_name": "Ujjain Well", "state": "Madhya Pradesh", "district": "Ujjain", "latitude": 23.1765, "longitude": 75.7885, "pre_monsoon_mbgl": 14.2, "post_monsoon_mbgl": 8.5, "fluctuation_mbgl": 5.7, "stage_of_extraction_pct": 112.1, "category": "OVER_EXPLOITED", "year": 2024}]'
                className="w-full mt-1 p-2.5 rounded-lg bg-surface border border-surface-border text-ink-primary font-mono text-[11px] resize-none focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={importing}
                className="px-4 py-1.5 rounded-lg bg-water text-background text-xs font-semibold hover:bg-water/90"
              >
                {importing ? 'Importing...' : 'Confirm Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
