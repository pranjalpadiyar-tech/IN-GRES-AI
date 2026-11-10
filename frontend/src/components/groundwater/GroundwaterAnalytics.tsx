import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Download, Filter, RefreshCw, Droplet, ArrowDownRight, Layers, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { GroundwaterSummary, StateMetric } from '../../types';

export const GroundwaterAnalytics: React.FC = () => {
  const [summary, setSummary] = useState<GroundwaterSummary | null>(null);
  const [states, setStates] = useState<StateMetric[]>([]);
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string>('All');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sumRes, statesRes, trendsRes] = await Promise.all([
        api.get('/groundwater/summary'),
        api.get('/groundwater/states'),
        api.get('/groundwater/trends'),
      ]);
      setSummary(sumRes.data);
      setStates(statesRes.data);
      setTrends(trendsRes.data);
    } catch (e) {
      console.error('Error fetching groundwater analytics', e);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    window.open('/api/v1/groundwater/export', '_blank');
  };

  // Pie chart data for national classification
  const pieData = summary
    ? [
        { name: 'Safe (<=70%)', value: summary.safe_pct, color: '#69C99A' },
        { name: 'Semi-Critical (70-90%)', value: summary.semi_critical_pct, color: '#E7B66B' },
        { name: 'Critical (90-100%)', value: summary.critical_pct, color: '#F2994A' },
        { name: 'Over-Exploited (>100%)', value: summary.over_exploited_pct, color: '#EF7777' },
        { name: 'Saline', value: summary.saline_pct, color: '#9B51E0' },
      ]
    : [];

  // Formatted trends data
  const trendData = trends
    ? trends.years.map((year: number, i: number) => ({
        year,
        waterLevelMbgl: trends.avg_water_levels_mbgl[i],
        extractionPct: trends.extraction_percentages[i],
        rechargeBcm: trends.recharge_volumes_bcm[i],
      }))
    : [];

  const filteredStates =
    selectedState === 'All'
      ? states
      : states.filter((s) => s.state.toLowerCase() === selectedState.toLowerCase());

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-ink-primary tracking-tight flex items-center gap-2">
            <Droplet className="w-6 h-6 text-water" />
            <span>National Groundwater Resource Analytics</span>
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Empirical baseline derived from the Central Ground Water Board (CGWB) & IN-GRES National Assessment
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            className="p-2 rounded-xl bg-surface border border-surface-border text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated transition-colors text-xs flex items-center gap-1.5"
            title="Refresh Live Data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl bg-water text-background hover:bg-water/90 transition-colors text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-surface border border-surface-border">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider">
              Annual Recharge
            </span>
            <div className="text-xl sm:text-2xl font-bold text-ink-primary mt-1">
              {summary.total_annual_recharge_bcm}{' '}
              <span className="text-xs font-normal text-water font-mono">BCM</span>
            </div>
            <p className="text-[11px] text-status-success mt-1 flex items-center gap-1">
              <span>+3.7%</span>
              <span className="text-ink-muted">from 2017 baseline</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface border border-surface-border">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider">
              Annual Extraction
            </span>
            <div className="text-xl sm:text-2xl font-bold text-ink-primary mt-1">
              {summary.total_extraction_bcm}{' '}
              <span className="text-xs font-normal text-water font-mono">BCM</span>
            </div>
            <p className="text-[11px] text-ink-muted mt-1">
              87% irrigation, 13% domestic/industry
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface border border-surface-border">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider">
              Stage of Extraction
            </span>
            <div className="text-xl sm:text-2xl font-bold text-ink-primary mt-1">
              {summary.national_stage_of_extraction_pct}%
            </div>
            <p className="text-[11px] text-status-success mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-status-success" />
              <span>Safe overall nationally</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface border border-surface-border">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider">
              Assessment Units
            </span>
            <div className="text-xl sm:text-2xl font-bold text-ink-primary mt-1">
              {summary.total_assessment_units.toLocaleString()}
            </div>
            <p className="text-[11px] text-ink-muted mt-1">
              Blocks, taluks, mandals & firkas
            </p>
          </div>
        </div>
      )}

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Decadal Historical Trends (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">
                Decadal Historical Trends (2014 – 2024)
              </h3>
              <p className="text-[11px] text-ink-muted">
                Average pre-monsoon water level (mbgl) vs. Extraction Stage (%)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#1E293B',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="waterLevelMbgl"
                  name="Avg Water Depth (mbgl)"
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#2563EB' }}
                />
                <Line
                  type="monotone"
                  dataKey="extractionPct"
                  name="Extraction Stage (%)"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#D97706' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* National Unit Classification Pie (1 Col) */}
        <div className="p-5 rounded-2xl bg-surface border border-surface-border flex flex-col">
          <h3 className="text-sm font-semibold text-ink-primary mb-1">
            Categorization of Assessment Units
          </h3>
          <p className="text-[11px] text-ink-muted mb-4">Percentage breakdown across India</p>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => `${val}%`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#1E293B',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {pieData.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[10px]">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-ink-secondary truncate">{d.name}</span>
                <span className="text-ink-primary font-bold ml-auto">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* State-Wise Recharge vs Extraction Bar Chart */}
      <div className="p-5 rounded-2xl bg-surface border border-surface-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-ink-primary">
              State-Wise Recharge vs. Extraction (BCM)
            </h3>
            <p className="text-[11px] text-ink-muted">
              Comparing extractable potential against actual draft across key hydrogeological regimes
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-ink-muted" />
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-ink-primary text-xs focus:outline-none focus:border-water/40"
            >
              <option value="All">All Major States</option>
              {states.map((s) => (
                <option key={s.state} value={s.state}>
                  {s.state}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredStates} margin={{ top: 10, right: 20, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#242725" />
              <XAxis
                dataKey="state"
                stroke="#64748B"
                fontSize={10}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#1E293B',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '16px' }} />
              <Bar dataKey="total_recharge_bcm" name="Total Recharge (BCM)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="total_extraction_bcm" name="Total Extraction (BCM)" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
