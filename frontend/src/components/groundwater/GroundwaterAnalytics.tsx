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
import { Download, Filter, RefreshCw, Droplet, ArrowDownRight, Layers, ShieldCheck, Activity } from 'lucide-react';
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
        { name: 'Safe (<=70%)', value: summary.safe_pct, color: '#36C9BD' },
        { name: 'Semi-Critical (70-90%)', value: summary.semi_critical_pct, color: '#E7B66B' },
        { name: 'Critical (90-100%)', value: summary.critical_pct, color: '#F2994A' },
        { name: 'Over-Exploited (>100%)', value: summary.over_exploited_pct, color: '#EF7777' },
        { name: 'Saline', value: summary.saline_pct, color: '#A855F7' },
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
    <div className="p-4 sm:p-8 space-y-8 max-w-7xl mx-auto animate-fade-in relative z-10">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ocean-border pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-card border border-ocean-aqua/30 text-ocean-aqua text-xs font-mono uppercase tracking-widest mb-2.5">
            <Activity className="w-3.5 h-3.5" />
            <span>National Telemetry</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
            Groundwater Resource Analytics
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-1 font-sans">
            Empirical baseline derived from the Central Ground Water Board (CGWB) & IN-GRES National Assessment
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl bg-ocean-card border border-ocean-border text-ink-secondary hover:text-ink-primary hover:border-ocean-aqua/40 transition-colors text-xs flex items-center gap-2"
            title="Refresh Live Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-ocean-aqua' : ''}`} />
            <span className="font-mono">Refresh</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2.5 rounded-xl bg-ocean-aqua text-ocean-bg hover:bg-ocean-aqua/90 transition-colors text-xs font-semibold flex items-center gap-2 shadow-subtle"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Editorial Large Numerical Typography KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-5 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card hover:border-ocean-aqua/40 transition-all">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider block">
              Annual Recharge
            </span>
            <div className="font-display text-3xl sm:text-4xl font-bold text-ink-primary mt-2">
              {summary.total_annual_recharge_bcm}{' '}
              <span className="text-xs font-normal text-ocean-aqua font-mono">BCM</span>
            </div>
            <p className="text-[11px] text-emerald-400 mt-2 font-mono flex items-center gap-1">
              <span>+3.7%</span>
              <span className="text-ink-muted">from 2017 baseline</span>
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card hover:border-ocean-aqua/40 transition-all">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider block">
              Annual Extraction
            </span>
            <div className="font-display text-3xl sm:text-4xl font-bold text-ink-primary mt-2">
              {summary.total_extraction_bcm}{' '}
              <span className="text-xs font-normal text-ocean-aqua font-mono">BCM</span>
            </div>
            <p className="text-[11px] text-ink-muted mt-2 font-sans">
              87% irrigation, 13% domestic/industry
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card hover:border-ocean-aqua/40 transition-all">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider block">
              Stage of Extraction
            </span>
            <div className="font-display text-3xl sm:text-4xl font-bold text-emerald-400 mt-2">
              {summary.national_stage_of_extraction_pct}%
            </div>
            <p className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Safe overall nationally</span>
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card hover:border-ocean-aqua/40 transition-all">
            <span className="text-[11px] text-ink-muted uppercase font-mono tracking-wider block">
              Assessment Units
            </span>
            <div className="font-display text-3xl sm:text-4xl font-bold text-ink-primary mt-2">
              {summary.total_assessment_units.toLocaleString()}
            </div>
            <p className="text-[11px] text-ink-muted mt-2 font-sans">
              Blocks, taluks, mandals & firkas
            </p>
          </div>
        </div>
      )}

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Decadal Historical Trends (2 Cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display font-semibold text-base text-ink-primary">
                Decadal Historical Trends (2014 – 2024)
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Average pre-monsoon water level (mbgl) vs. Extraction Stage (%)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="year" stroke="#768B8E" fontSize={11} tickLine={false} />
                <YAxis stroke="#768B8E" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B222D',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#F4F1E8',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line
                  type="monotone"
                  dataKey="waterLevelMbgl"
                  name="Avg Water Depth (mbgl)"
                  stroke="#36C9BD"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#36C9BD' }}
                />
                <Line
                  type="monotone"
                  dataKey="extractionPct"
                  name="Extraction Stage (%)"
                  stroke="#E7B66B"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#E7B66B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* National Unit Classification Pie (1 Col) */}
        <div className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card flex flex-col justify-between">
          <div>
            <h3 className="font-display font-semibold text-base text-ink-primary mb-1">
              Assessment Categorization
            </h3>
            <p className="text-xs text-ink-muted mb-4">GEC-2015 national breakdown</p>
          </div>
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
                    backgroundColor: '#0B222D',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '10px',
                    fontSize: '11px',
                    color: '#F4F1E8',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-ocean-border font-mono text-[11px]">
            {pieData.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-ink-secondary truncate">{d.name}</span>
                <span className="text-ink-primary font-bold ml-auto">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* State-Wise Recharge vs Extraction Bar Chart */}
      <div className="p-6 rounded-2xl bg-ocean-card/85 border border-ocean-border shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display font-semibold text-base text-ink-primary">
              State-Wise Recharge vs. Extraction (BCM)
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Comparing extractable potential against actual draft across key hydrogeological regimes
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-ink-muted" />
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-ocean-surface border border-ocean-border text-ink-primary text-xs focus:outline-none focus:border-ocean-aqua/60"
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
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="state"
                stroke="#768B8E"
                fontSize={10}
                interval={0}
                angle={-25}
                textAnchor="end"
              />
              <YAxis stroke="#768B8E" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B222D',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '10px',
                  fontSize: '11px',
                  color: '#F4F1E8',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '16px' }} />
              <Bar dataKey="total_recharge_bcm" name="Total Recharge (BCM)" fill="#36C9BD" radius={[4, 4, 0, 0]} />
              <Bar dataKey="total_extraction_bcm" name="Total Extraction (BCM)" fill="#EF7777" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default GroundwaterAnalytics;
