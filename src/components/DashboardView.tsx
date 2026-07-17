'use client';

import React from 'react';
import { System, DashboardMockData } from '../types';
import KpiCards from './KpiCards';
import ChartRenderer from './Charts';
import DataTable from './DataTable';
import { 
  RefreshCw, 
  Wifi, 
  AlertTriangle, 
  Clock, 
  Database,
  Filter,
  ChevronDown,
  ChevronUp,
  X,
  RotateCcw,
  MapPin,
  Calendar,
  User,
  Activity
} from 'lucide-react';

interface DashboardViewProps {
  system: System;
  officeName: string;
  data: DashboardMockData;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  lastUpdated: Date | null;
  filters?: any;
  onApplyFilters?: (filters: any) => void;
}

export default function DashboardView({
  system,
  officeName,
  data,
  isLoading,
  error,
  onRefresh,
  lastUpdated,
  filters,
  onApplyFilters
}: DashboardViewProps) {
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);
  const [trendGranularity, setTrendGranularity] = React.useState<'day' | 'month' | 'year'>('month');
  const [tableTab, setTableTab] = React.useState<'regions' | 'schools' | 'programs'>('regions');
  const [localFilters, setLocalFilters] = React.useState(filters || {
    regionCode: '',
    academicYear: '',
    calendarId: '',
    status: '',
    sex: '',
    startDate: '',
    endDate: '',
    schoolId: '',
    programId: '',
  });

  // Sync local filters with parent when parent filters change
  React.useEffect(() => {
    if (filters) {
      setLocalFilters(filters);
    }
  }, [filters]);

  const handleLocalFilterChange = (field: string, value: string) => {
    setLocalFilters((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (onApplyFilters) {
      onApplyFilters(localFilters);
    }
    setIsFilterOpen(false);
  };

  const handleReset = () => {
    const cleared = {
      regionCode: '',
      academicYear: '',
      calendarId: '',
      status: '',
      sex: '',
      startDate: '',
      endDate: '',
      schoolId: '',
      programId: '',
    };
    setLocalFilters(cleared);
    if (onApplyFilters) {
      onApplyFilters(cleared);
    }
  };

  const handleRemoveSingleFilter = (field: string) => {
    const updated = {
      ...localFilters,
      [field]: ''
    };
    setLocalFilters(updated);
    if (onApplyFilters) {
      onApplyFilters(updated);
    }
  };

  const activeFiltersCount = Object.entries(filters || {})
    .filter(([_, val]) => val !== '')
    .length;

  const PH_REGIONS = [
    { code: '01', name: 'Region I (Ilocos)' },
    { code: '02', name: 'Region II (Cagayan Valley)' },
    { code: '03', name: 'Region III (Central Luzon)' },
    { code: '04', name: 'Region IV-A (CALABARZON)' },
    { code: '05', name: 'Region V (Bicol)' },
    { code: '06', name: 'Region VI (Western Visayas)' },
    { code: '07', name: 'Region VII (Central Visayas)' },
    { code: '08', name: 'Region VIII (Eastern Visayas)' },
    { code: '09', name: 'Region IX (Zamboanga Peninsula)' },
    { code: '10', name: 'Region X (Northern Mindanao)' },
    { code: '11', name: 'Region XI (Davao)' },
    { code: '12', name: 'Region XII (SOCCSKSARGEN)' },
    { code: '13', name: 'Region XIII (Caraga)' },
    { code: '14', name: 'BARMM' },
    { code: '16', name: 'CAR' },
    { code: '17', name: 'Region IV-B (MIMAROPA)' },
    { code: '18', name: 'Negros Island Region (NIR)' },
    { code: '19', name: 'NCR (National Capital Region)' },
  ];

  const showTableTabs = !!(data as any).schoolsTable && !!(data as any).programsTable;

  const getSelectedTableData = () => {
    if (tableTab === 'schools' && (data as any).schoolsTable) {
      return (data as any).schoolsTable;
    }
    if (tableTab === 'programs' && (data as any).programsTable) {
      return (data as any).programsTable;
    }
    return data.table;
  };

  const handleExportCsv = () => {
    const activeTable = getSelectedTableData();
    if (!activeTable.rows.length) return;

    const headers = activeTable.headers;
    const rows = activeTable.rows;

    const csvContent = [
      headers.join(','),
      ...rows.map((row: any) => 
        headers.map((header: any) => {
          const val = row[header] ?? '';
          // Escape double quotes by doubling them
          const escaped = val.toString().replace(/"/g, '""');
          return `"${escaped}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${system.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-data.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Dashboard Top Header */}
      <div className="glass-panel rounded-2xl p-6 bg-white flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 truncate max-w-full">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50/70 text-indigo-600 uppercase tracking-wide">
              {officeName}
            </span>
            {system.apiUrl ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-650 flex items-center gap-1">
                <Wifi className="h-3 w-3 text-emerald-500" />
                Live API Endpoint
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-650 flex items-center gap-1">
                <Database className="h-3 w-3 text-indigo-500" />
                Simulation Mock
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-zinc-950 tracking-tight truncate">{system.name}</h2>
          <p className="text-xs text-zinc-600 max-w-2xl line-clamp-2 leading-relaxed font-medium">
            {system.description || "Unified operational analytics and system metric details."}
          </p>
          {system.apiUrl && (
            <p className="text-[10px] text-zinc-500 font-mono flex items-center gap-1 select-all truncate">
              URL: <span className="hover:text-zinc-800 transition-colors">{system.apiUrl}</span>
            </p>
          )}
        </div>

        {/* Header Right Interactions */}
        <div className="flex items-center gap-4 flex-wrap md:flex-nowrap">
          {lastUpdated && (
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wide block">Last Synced</span>
              <span className="text-xs text-zinc-700 font-mono flex items-center gap-1 mt-0.5">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          )}

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync Data</span>
          </button>
        </div>
      </div>

      {/* Filter Button & Collapsible Panel (BPMSP Portal Specific) */}
      {system.id === 'bpmsp' && (
        <div className="glass-panel rounded-2xl bg-white overflow-hidden">
          {/* Header Bar toggler */}
          <div 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="px-6 py-4 flex items-center justify-between cursor-pointer select-none hover:bg-zinc-50/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Filter className="h-4.5 w-4.5 text-indigo-650" />
              <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-wide flex items-center gap-2">
                Filter Dashboard
                {activeFiltersCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] bg-indigo-100 text-indigo-600 font-bold">
                    {activeFiltersCount}
                  </span>
                )}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {isFilterOpen ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
            </div>
          </div>

          {/* Form Content */}
          {isFilterOpen && (
            <form onSubmit={handleApply} className="px-6 pb-6 pt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* Region Code Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Region
                  </label>
                  <select
                    value={localFilters.regionCode}
                    onChange={e => handleLocalFilterChange('regionCode', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">All Regions</option>
                    {PH_REGIONS.map(r => (
                      <option key={r.code} value={r.code}>{r.name}</option>
                    ))}
                  </select>
                </div>

                {/* Status Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1">
                    <Activity className="h-3 w-3" /> Status
                  </label>
                  <select
                    value={localFilters.status}
                    onChange={e => handleLocalFilterChange('status', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">All Statuses</option>
                    <option value="evaluated">Initially Accepted</option>
                    <option value="pending">Pending</option>
                    <option value="under review">Under Review</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* Sex/Gender Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1">
                    <User className="h-3 w-3" /> Gender
                  </label>
                  <select
                    value={localFilters.sex}
                    onChange={e => handleLocalFilterChange('sex', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">All Genders</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                {/* Academic Year */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Academic Year
                  </label>
                  <select
                    value={localFilters.academicYear}
                    onChange={e => handleLocalFilterChange('academicYear', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">All Years</option>
                    <option value="2026-2027">2026-2027</option>
                    <option value="2025-2026">2025-2026</option>
                    <option value="2024-2025">2024-2025</option>
                  </select>
                </div>

                {/* Calendar ID */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Calendar ID</label>
                  <input
                    type="text"
                    placeholder="e.g. 64b8f05..."
                    value={localFilters.calendarId}
                    onChange={e => handleLocalFilterChange('calendarId', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* School ID */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">School ID</label>
                  <input
                    type="text"
                    placeholder="e.g. SCH-0123"
                    value={localFilters.schoolId}
                    onChange={e => handleLocalFilterChange('schoolId', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Program ID */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Program ID</label>
                  <input
                    type="text"
                    placeholder="e.g. PROG-55"
                    value={localFilters.programId}
                    onChange={e => handleLocalFilterChange('programId', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Start Date */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">Start Date</label>
                  <input
                    type="date"
                    value={localFilters.startDate}
                    onChange={e => handleLocalFilterChange('startDate', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* End Date */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">End Date</label>
                  <input
                    type="date"
                    value={localFilters.endDate}
                    onChange={e => handleLocalFilterChange('endDate', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-650 hover:text-zinc-900 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-md transition-all cursor-pointer"
                >
                  Apply Filters
                </button>
              </div>
            </form>
          )}

          {/* Active Filter Tags Display */}
          {activeFiltersCount > 0 && (
            <div className="px-6 pb-4 flex flex-wrap items-center gap-2 pt-3">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Active:</span>
              {Object.entries(filters || {}).map(([key, val]) => {
                if (!val) return null;
                const getFilterLabel = (k: string, v: string) => {
                  if (k === 'regionCode') {
                    const resolvedName = (data as any).resolvedFilters?.regionName;
                    if (resolvedName) return `Region: ${resolvedName}`;
                    const found = PH_REGIONS.find(r => r.code === v);
                    return `Region: ${found ? found.name : v}`;
                  }
                  if (k === 'status') return `Status: ${v}`;
                  if (k === 'sex') return `Gender: ${v}`;
                  if (k === 'academicYear') return `AY: ${v}`;
                  if (k === 'calendarId') return `Calendar: ${v}`;
                  if (k === 'schoolId') {
                    const resolvedName = (data as any).resolvedFilters?.schoolName;
                    return `School: ${resolvedName || v}`;
                  }
                  if (k === 'programId') {
                    const resolvedName = (data as any).resolvedFilters?.programName;
                    return `Program: ${resolvedName || v}`;
                  }
                  if (k === 'startDate') return `Start: ${v}`;
                  if (k === 'endDate') return `End: ${v}`;
                  return `${k}: ${v}`;
                };
                return (
                  <span 
                    key={key} 
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-600"
                  >
                    <span>{getFilterLabel(key, val as string)}</span>
                    <button 
                      type="button"
                      onClick={() => handleRemoveSingleFilter(key)}
                      className="p-0.5 rounded-full hover:bg-indigo-100 transition-colors text-indigo-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
              <button 
                type="button"
                onClick={handleReset}
                className="text-[10px] font-semibold text-zinc-500 hover:text-zinc-800 flex items-center gap-1 transition-colors ml-2 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          )}
        </div>
      )}

      {/* Connection Errors Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50/50 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold text-rose-700">Endpoint Connection Failure</h4>
            <p className="text-xs text-zinc-600 leading-relaxed">
              UniDash was unable to query the custom API endpoint directly due to a connection or payload error. 
              Details: <code className="text-[11px] font-mono text-rose-700 bg-rose-100/50 px-1.5 py-0.5 rounded">{error}</code>
            </p>
            <div className="pt-2 flex gap-3">
              <span className="text-[10px] font-semibold text-zinc-500 italic">
                Currently displaying offline fallback data simulator.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards Row */}
      {data.kpis.length > 0 && (
        <KpiCards kpis={data.kpis} />
      )}

      {system.id === 'spisys' ? (
        <div className="space-y-6">
          {/* SUCs side-by-side Rankings lists */}
          {(data as any).topSucsByPrograms && (data as any).topSucsByMembers && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top SUCs by Program Count Card */}
              <div className="glass-panel rounded-2xl p-5 w-full flex flex-col bg-white shadow-sm">
                <h3 className="text-xs font-semibold text-zinc-450/80 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  🏆 Top SUCs by Program Count
                </h3>
                <div className="space-y-3.5">
                  {(data as any).topSucsByPrograms.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-zinc-50/50 last:border-b-0 pb-1.5 last:pb-0">
                      <div className="flex items-center gap-2.5 truncate max-w-[75%]">
                        <span className="font-semibold text-zinc-400 w-5 text-right">{item.rank}</span>
                        <span className="font-semibold text-zinc-800 truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-zinc-400 font-medium">Programs:</span>
                        <span className="bg-indigo-50 text-indigo-650 px-2 py-0.5 rounded-full font-bold font-mono text-[10px]">
                          {item.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top SUCs by Member Count Card */}
              <div className="glass-panel rounded-2xl p-5 w-full flex flex-col bg-white shadow-sm">
                <h3 className="text-xs font-semibold text-zinc-455/80 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  🏆 Top SUCs by Member Count
                </h3>
                <div className="space-y-3.5">
                  {(data as any).topSucsByMembers.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-zinc-50/50 last:border-b-0 pb-1.5 last:pb-0">
                      <div className="flex items-center gap-2.5 truncate max-w-[75%]">
                        <span className="font-semibold text-zinc-400 w-5 text-right">{item.rank}</span>
                        <span className="font-semibold text-zinc-800 truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-zinc-400 font-medium">Members:</span>
                        <span className="bg-indigo-50 text-indigo-650 px-2 py-0.5 rounded-full font-bold font-mono text-[10px]">
                          {item.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUCs by Region (vertical bar) & Top 10 SUCs by Campus Count (horizontal bar) */}
          {data.charts.length >= 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartRenderer data={data.charts[0]} />
              <ChartRenderer data={data.charts[1]} />
            </div>
          )}

          {/* SUC Program Quality Ranking Table (col-span-2) & Accreditation Levels (col-span-1) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {data.table.rows.length > 0 && (
              <div className="lg:col-span-2 flex flex-col h-full">
                <DataTable 
                  data={data.table} 
                  title="🏆 SUC Program Quality Ranking"
                  onExportCsv={handleExportCsv}
                />
              </div>
            )}
            {data.charts.length >= 3 && (
              <div className="lg:col-span-1 flex flex-col h-full">
                <ChartRenderer data={data.charts[2]} />
              </div>
            )}
          </div>
        </div>
      ) : system.id === 'travel-authority' ? (
        <div className="space-y-6">
          {/* Row 1: SUC Bar Chart (2/3) & Travel Type Donut Chart (1/3) */}
          {data.charts.length >= 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 flex flex-col h-full">
                <ChartRenderer data={data.charts[0]} />
              </div>
              <div className="lg:col-span-1 flex flex-col h-full">
                <ChartRenderer data={data.charts[1]} />
              </div>
            </div>
          )}

          {/* Row 2: Detail Table (2/3) & Detailed Status Donut Chart (1/3) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {data.table.rows.length > 0 && (
              <div className="lg:col-span-2 flex flex-col h-full">
                <DataTable 
                  data={data.table} 
                  title="✈️ State Universities / Colleges (SUC) Travel Permits Issued"
                  onExportCsv={handleExportCsv}
                />
              </div>
            )}
            {data.charts.length >= 3 && (
              <div className="lg:col-span-1 flex flex-col h-full">
                <ChartRenderer data={data.charts[2]} />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Trends Line Chart Card */}
          {(data as any).trends && (
            <div className="glass-panel rounded-2xl p-5 w-full flex flex-col relative bg-white shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider">
                    Application & Evaluation Trends
                  </h3>
                  <p className="text-[10px] text-zinc-500 font-semibold mt-1">
                    Visualizing volume progression by date granularity
                  </p>
                </div>
                <div className="flex rounded-lg bg-zinc-100 p-0.5 self-start">
                  {(['day', 'month', 'year'] as const).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setTrendGranularity(g)}
                      className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        trendGranularity === g
                          ? 'bg-white text-indigo-650 shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div className="w-full">
                <ChartRenderer data={(data as any).trends[trendGranularity]} hideWrapper={true} />
              </div>
            </div>
          )}

          {/* Charts Grid */}
          {data.charts.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {data.charts.map((chart, idx) => (
                <ChartRenderer key={idx} data={chart} />
              ))}
            </div>
          )}

          {/* Tabular Records */}
          {getSelectedTableData().rows.length > 0 && (
            <div className="space-y-4">
              {/* Segmented Table Tabs */}
              {showTableTabs && (
                <div className="flex gap-2 bg-zinc-150/40 p-1.5 rounded-xl w-fit">
                  {(['regions', 'schools', 'programs'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setTableTab(tab)}
                      className={`px-4 py-2 text-[10px] font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer ${
                        tableTab === tab
                          ? 'bg-white text-indigo-650 shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      {tab === 'regions' ? 'Region Distribution' : tab === 'schools' ? 'HEIs / Schools' : 'Programs List'}
                    </button>
                  ))}
                </div>
              )}
              
              <DataTable 
                data={getSelectedTableData()} 
                title={
                  tableTab === 'regions' 
                    ? 'Regional Application Volume & Evaluation Rates' 
                    : tableTab === 'schools' 
                      ? 'Complete List of Higher Education Institutions with Applications' 
                      : 'Complete List of Academic Programs with Applications'
                } 
                onExportCsv={handleExportCsv}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
