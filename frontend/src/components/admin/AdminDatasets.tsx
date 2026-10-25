import React, { useState, useEffect } from 'react';
import { Database, Upload, CheckCircle2, FileSpreadsheet, Plus, Trash2, MapPin, Search } from 'lucide-react';
import { api } from '../../services/api';

export const AdminDatasets: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'datasets' | 'stations'>('stations');
  const [datasets, setDatasets] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Bulk Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [datasetName, setDatasetName] = useState('');
  const [rawJson, setRawJson] = useState('');
  const [importing, setImporting] = useState(false);

  // Add Single Station Modal
  const [showAddStationModal, setShowAddStationModal] = useState(false);
  const [stationForm, setStationForm] = useState({
    station_code: '',
    station_name: '',
    state: 'Madhya Pradesh',
    district: '',
    latitude: 23.0,
    longitude: 77.0,
    basin: 'Ganga Basin',
    pre_monsoon_mbgl: 10.5,
    post_monsoon_mbgl: 6.2,
    fluctuation_mbgl: 4.3,
    stage_of_extraction_pct: 65.0,
    category: 'SAFE',
    year: 2024,
  });
  const [addingStation, setAddingStation] = useState(false);

  useEffect(() => {
    fetchDatasets();
    fetchStations();
  }, []);

  const fetchDatasets = async () => {
    try {
      const res = await api.get('/admin/datasets');
      setDatasets(res.data);
    } catch (e) {
      console.error('Failed to load datasets', e);
    }
  };

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/groundwater/observations?limit=200');
      setStations(res.data);
    } catch (e) {
      console.error('Failed to load stations', e);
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
      await fetchStations();
    } catch (err: any) {
      alert(err.message || 'Invalid JSON format');
    } finally {
      setImporting(false);
    }
  };

  const handleCreateStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stationForm.station_code || !stationForm.station_name || !stationForm.district) {
      alert('Please fill in required fields.');
      return;
    }

    setAddingStation(true);
    try {
      await api.post('/admin/groundwater/stations', stationForm);
      alert('Station added successfully!');
      setShowAddStationModal(false);
      setStationForm({
        station_code: '',
        station_name: '',
        state: 'Madhya Pradesh',
        district: '',
        latitude: 23.0,
        longitude: 77.0,
        basin: 'Ganga Basin',
        pre_monsoon_mbgl: 10.5,
        post_monsoon_mbgl: 6.2,
        fluctuation_mbgl: 4.3,
        stage_of_extraction_pct: 65.0,
        category: 'SAFE',
        year: 2024,
      });
      await fetchStations();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create station');
    } finally {
      setAddingStation(false);
    }
  };

  const handleDeleteStation = async (stationId: string, stationName: string) => {
    if (!confirm(`Are you sure you want to delete observation well "${stationName}"?`)) {
      return;
    }
    try {
      await api.delete(`/admin/groundwater/stations/${stationId}`);
      await fetchStations();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete station');
    }
  };

  const filteredStations = stations.filter(
    (s) =>
      s.station_name.toLowerCase().includes(search.toLowerCase()) ||
      s.station_code.toLowerCase().includes(search.toLowerCase()) ||
      s.state.toLowerCase().includes(search.toLowerCase()) ||
      s.district.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-6xl animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-water" />
            <span>Groundwater Datasets & Observation Registry</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Central repository of official IN-GRES and CGWB observation registries across India
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddStationModal(true)}
            className="px-3 py-1.5 rounded-xl bg-water text-background hover:bg-water/90 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Station</span>
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-surface-border hover:bg-surface text-ink-primary text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4 text-water" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-surface-border">
        <button
          onClick={() => setActiveTab('stations')}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'stations'
              ? 'border-water text-water'
              : 'border-transparent text-ink-muted hover:text-ink-primary'
          }`}
        >
          Observation Wells & Stations ({stations.length})
        </button>
        <button
          onClick={() => setActiveTab('datasets')}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'datasets'
              ? 'border-water text-water'
              : 'border-transparent text-ink-muted hover:text-ink-primary'
          }`}
        >
          Dataset Sync Packages ({datasets.length})
        </button>
      </div>

      {activeTab === 'stations' && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by station, code, state, district..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-surface-elevated border border-surface-border text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-water/40"
            />
          </div>

          <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-elevated border-b border-surface-border text-ink-muted font-mono uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Station</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Water Level (mbgl)</th>
                    <th className="py-3 px-4">Extraction %</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border/60">
                  {filteredStations.map((s) => (
                    <tr key={s.id || s.station_code} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink-primary">{s.station_name}</div>
                        <div className="text-ink-muted font-mono text-[10px]">{s.station_code}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-ink-secondary">{s.district}, {s.state}</div>
                        <div className="text-ink-muted text-[10px] flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5" />
                          <span>{s.latitude.toFixed(3)}, {s.longitude.toFixed(3)}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div>Pre: <span className="text-water">{s.pre_monsoon_mbgl}m</span></div>
                        <div className="text-ink-muted">Post: {s.post_monsoon_mbgl}m</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold">
                        <span className={s.stage_of_extraction_pct > 100 ? 'text-status-error' : s.stage_of_extraction_pct > 70 ? 'text-status-warning' : 'text-status-success'}>
                          {s.stage_of_extraction_pct}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            s.category === 'SAFE'
                              ? 'bg-status-success/15 text-status-success'
                              : s.category === 'SEMI_CRITICAL'
                              ? 'bg-water/20 text-water'
                              : s.category === 'CRITICAL'
                              ? 'bg-status-warning/20 text-status-warning'
                              : 'bg-status-error/15 text-status-error'
                          }`}
                        >
                          {s.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDeleteStation(s.id || s.station_code, s.station_name)}
                          className="p-1 rounded text-ink-muted hover:text-status-error hover:bg-status-error/10 transition-colors"
                          title="Delete observation well"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredStations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-ink-muted">
                        No observation wells found matching search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'datasets' && (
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
      )}

      {/* Add Station Modal */}
      {showAddStationModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated border border-surface-border rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="font-semibold text-sm text-ink-primary flex items-center gap-2">
                <Plus className="w-4 h-4 text-water" />
                <span>Add Observation Well</span>
              </h3>
              <button onClick={() => setShowAddStationModal(false)} className="text-ink-muted hover:text-ink-primary text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateStation} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Station Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CGWB-MP-99"
                    value={stationForm.station_code}
                    onChange={(e) => setStationForm({ ...stationForm, station_code: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Station Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bhopal Central Well"
                    value={stationForm.station_name}
                    onChange={(e) => setStationForm({ ...stationForm, station_name: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ink-muted block mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={stationForm.state}
                    onChange={(e) => setStationForm({ ...stationForm, state: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-ink-muted block mb-1">District *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bhopal"
                    value={stationForm.district}
                    onChange={(e) => setStationForm({ ...stationForm, district: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={stationForm.latitude}
                    onChange={(e) => setStationForm({ ...stationForm, latitude: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={stationForm.longitude}
                    onChange={(e) => setStationForm({ ...stationForm, longitude: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Pre-Monsoon (mbgl)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={stationForm.pre_monsoon_mbgl}
                    onChange={(e) => setStationForm({ ...stationForm, pre_monsoon_mbgl: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Post-Monsoon (mbgl)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={stationForm.post_monsoon_mbgl}
                    onChange={(e) => setStationForm({ ...stationForm, post_monsoon_mbgl: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-ink-muted block mb-1">Extraction (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={stationForm.stage_of_extraction_pct}
                    onChange={(e) => setStationForm({ ...stationForm, stage_of_extraction_pct: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-ink-muted block mb-1">Category</label>
                <select
                  value={stationForm.category}
                  onChange={(e) => setStationForm({ ...stationForm, category: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-ink-primary text-xs focus:outline-none"
                >
                  <option value="SAFE">SAFE (&lt;70% extraction)</option>
                  <option value="SEMI_CRITICAL">SEMI_CRITICAL (70-90% extraction)</option>
                  <option value="CRITICAL">CRITICAL (90-100% extraction)</option>
                  <option value="OVER_EXPLOITED">OVER_EXPLOITED (&gt;100% extraction)</option>
                  <option value="SALINE">SALINE (Quality affected)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setShowAddStationModal(false)}
                  className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingStation}
                  className="px-4 py-1.5 rounded-lg bg-water text-background text-xs font-semibold hover:bg-water/90 disabled:opacity-50"
                >
                  {addingStation ? 'Saving...' : 'Add Station'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                className="px-4 py-1.5 rounded-lg bg-water text-background text-xs font-semibold hover:bg-water/90 disabled:opacity-50"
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
