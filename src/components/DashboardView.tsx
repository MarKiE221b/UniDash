'use client';

import React from 'react';
import { System, DashboardMockData, ChartData, BpmsRegionProcessingItem, BpmsRegionSlotItem, EAgendaData } from '../types';
import KpiCards from './KpiCards';
import ChartRenderer from './Charts';
import DataTable from './DataTable';
import TasDashboardView from './TasDashboardView';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  BarChart,
  Bar,
  Treemap,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  MdDescription,
  MdAssessment,
  MdSchool,
  MdAccessible,
  MdTrendingUp,
  MdTimeline,
  MdToday,
  MdDateRange,
  MdCalendarToday,
  MdSearch,
  MdBarChart,
  MdTableChart,
  MdViewQuilt,
  MdOpenInNew,
} from 'react-icons/md';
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
  Activity,
  FileText,
  BarChart2,
  GraduationCap,
  Accessibility,
  TrendingUp,
  Table,
  LayoutGrid,
  Search,
  ExternalLink,
  CheckCircle2,
  Download,
  Users,
  Award
} from 'lucide-react';


interface DashboardViewProps {
  system: System;
  officeName: string;
  data: DashboardMockData;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  lastUpdated: Date | null;
  /** The TAS office the shown data was fetched for (lags filters.office while loading). */
  dataOffice?: string;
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
  dataOffice = '',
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
    programId: '', office: '',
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
      programId: '', office: '',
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

  // TAS office filter. The option list comes from the unfiltered response's oicData, since a
  // filtered response only lists the selected office; it is kept across office switches.
  const isTas = system.id === 'travel-authority';
  const selectedOffice: string = filters?.office || '';
  // The filter value is the office's stable id; the name is the fallback for payloads without ids.
  const [tasOffices, setTasOffices] = React.useState<{ value: string; label: string }[]>([]);
  const unfilteredOffices = isTas && !dataOffice && data.tasData
    ? [...data.tasData.charts.oicData]
        .sort((a, b) => b.count - a.count)
        .map(o => ({ value: o.id ?? o.name, label: o.name }))
    : null;
  const officesKey = (list: { value: string; label: string }[]) => list.map(o => `${o.value}\t${o.label}`).join('\n');
  if (unfilteredOffices && officesKey(unfilteredOffices) !== officesKey(tasOffices)) {
    setTasOffices(unfilteredOffices);
  }
  const officeOptions = selectedOffice && !tasOffices.some(o => o.value === selectedOffice)
    ? [...tasOffices, { value: selectedOffice, label: selectedOffice }]
    : tasOffices;

  const handleOfficeChange = (office: string) => {
    if (onApplyFilters) {
      onApplyFilters({ ...(filters || localFilters), office });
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
          {isTas && officeOptions.length > 0 && (
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wide flex items-center gap-1">
                <Filter className="h-3 w-3" />
                Office
              </span>
              <select
                value={selectedOffice}
                onChange={e => handleOfficeChange(e.target.value)}
                disabled={isLoading}
                className={`text-xs font-semibold rounded-lg border px-2.5 py-1.5 max-w-[16rem] cursor-pointer outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-60 ${
                  selectedOffice ? 'border-indigo-300 bg-indigo-50/60 text-indigo-700' : 'border-zinc-200 bg-white text-zinc-800'
                }`}
              >
                <option value="">All offices</option>
                {officeOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          )}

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

      {system.id === 'bpmsp' ? (
        <BpmsDashboardView data={data} />
      ) : system.id === 'spisys' ? (
        <div className="space-y-6">
          {/* KPI Cards Row */}
          {data.kpis.length > 0 && <KpiCards kpis={data.kpis} />}

          {(data as any).topSucsByPrograms && (
            <div className="glass-panel rounded-2xl p-5 w-full flex flex-col bg-white shadow-xs">
              <h3 className="text-xs font-semibold text-zinc-450/80 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                🏆 Top SUCs by Program Count
              </h3>
              <div className="space-y-3.5">
                {(data as any).topSucsByPrograms.map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-zinc-50/50 last:border-b-0 pb-1.5 last:pb-0">
                    <div className="flex items-center gap-2.5 truncate max-w-[85%]">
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
        <TasDashboardView
          data={data}
          office={dataOffice}
          pendingOffice={
            selectedOffice !== dataOffice
              ? officeOptions.find(o => o.value === selectedOffice)?.label ?? (selectedOffice || 'All offices')
              : ''
          }
          isLoading={isLoading}
          onSelectOffice={onApplyFilters ? handleOfficeChange : undefined}
          onExportCsv={handleExportCsv}
        />
      ) : system.id === 'e-agenda' ? (
        <EAgendaDashboardView data={data} onExportCsv={handleExportCsv} />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards Row */}
          {data.kpis.length > 0 && <KpiCards kpis={data.kpis} />}

          {/* Trends Line Chart Card */}
          {(data as any).trends && (
            <div className="glass-panel rounded-2xl p-5 w-full flex flex-col relative bg-white shadow-xs space-y-4">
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
                      className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${trendGranularity === g
                          ? 'bg-white text-indigo-650 shadow-xs'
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
                      className={`px-4 py-2 text-[10px] font-bold uppercase tracking-wider transition-all rounded-lg cursor-pointer ${tableTab === tab
                          ? 'bg-white text-indigo-650 shadow-xs'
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

/* =======================================================
   BPMS DEDICATED VIEW & SUB-COMPONENTS (EXACT BPMS RECHARTS)
   ======================================================= */
function BpmsDashboardView({ data }: { data: DashboardMockData }) {
  const bpms = data.bpmsData || {};

  return (
    <div className="min-h-screen bg-gray-50 -mx-6 -my-6 p-6 space-y-6">

      {/* 1. Stat Cards Row */}
      <BpmsStatCards analytics={bpms.statCards} />

      {/* 2. Application Submissions Trend (AreaChart) */}
      <BpmsApplicationTrendChart trendData={bpms.trendData} />

      {/* 3. Status Pie Charts Row (3 Donut Charts) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <BpmsStatusPieCard
          title="Applications"
          icon={MdDescription}
          iconColor="text-blue-600"
          rows={bpms.applicationStatuses || []}
          colors={["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280"]}
        />
        <BpmsStatusPieCard
          title="Initially Accepted"
          icon={MdAssessment}
          iconColor="text-purple-600"
          rows={bpms.evaluationStatuses || []}
          colors={["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#6b7280"]}
        />
        <BpmsStatusPieCard
          title="Awards"
          icon={MdSchool}
          iconColor="text-green-600"
          rows={bpms.awardStatuses || []}
          colors={["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280"]}
        />
      </div>

      {/* 4. Top Programs & Top Schools Bar Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BpmsTopBarChartCard
          title="Top Programs Chosen"
          items={bpms.topPrograms || []}
          color="#10b981"
        />
        <BpmsTopBarChartCard
          title="Top Schools Chosen"
          items={bpms.topSchools || []}
          color="#3b82f6"
        />
      </div>

      {/* 5. Region Distribution Treemap & Special Groups Bar Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BpmsRegionTreemap data={bpms.regionDistribution || []} />
        <BpmsSpecialGroupsChartCard data={bpms.specialGroups || []} />
      </div>

      {/* 6. Region Application Processing Analysis Card */}
      <BpmsRegionProcessingAnalysisCard regionProcessing={bpms.regionProcessing} />

      {/* 7. Region Applicants vs Slots Table Card */}
      <BpmsRegionSlotsTableCard regionSlots={bpms.regionSlots} />
    </div>
  );
}

/* 1. DashboardStatCards */
function BpmsStatCards({ analytics }: { analytics?: any }) {
  const stats = analytics || {
    totalApplications: 31390,
    initiallyAccepted: 14257,
    avgScore: 87.69,
    awardsCount: 0,
    financialBenefit: 0,
    specialEquityCount: 2493,
  };

  const StatCard = ({ label, value, subtitle, icon: Icon, iconBg, iconColor, borderColor }: any) => (
    <div className={`bg-white rounded-xl shadow-xs border border-gray-100 p-5 hover:shadow-md transition-shadow border-l-4 ${borderColor}`}>
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1 truncate">{subtitle}</p>}
        </div>
        <div className={`${iconBg} p-3 rounded-xl shrink-0`}>
          <Icon className={`w-7 h-7 ${iconColor}`} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Applications"
        value={stats.totalApplications.toLocaleString()}
        icon={MdDescription}
        iconBg="bg-blue-50"
        iconColor="text-blue-600"
        borderColor="border-l-blue-500"
      />
      <StatCard
        label="Initially Accepted"
        value={stats.initiallyAccepted.toLocaleString()}
        subtitle={`Avg score: ${stats.avgScore}`}
        icon={MdAssessment}
        iconBg="bg-purple-50"
        iconColor="text-purple-600"
        borderColor="border-l-purple-500"
      />
      <StatCard
        label="Awards"
        value={stats.awardsCount.toLocaleString()}
        subtitle={`₱${stats.financialBenefit.toLocaleString()}`}
        icon={MdSchool}
        iconBg="bg-green-50"
        iconColor="text-green-600"
        borderColor="border-l-green-500"
      />
      <StatCard
        label="Special Equity"
        value={stats.specialEquityCount.toLocaleString()}
        icon={MdAccessible}
        iconBg="bg-amber-50"
        iconColor="text-amber-600"
        borderColor="border-l-amber-500"
      />
    </div>
  );
}

/* 2. ApplicationTrendChart (Recharts AreaChart) */
function BpmsApplicationTrendChart({ trendData }: { trendData?: any }) {
  const [granularity, setGranularity] = React.useState<'hour' | 'day' | 'month' | 'year'>('day');

  const defaultData = {
    hour: [
      { period: '08:00', count: 120 },
      { period: '10:00', count: 480 },
      { period: '12:00', count: 890 },
      { period: '14:00', count: 1300 },
      { period: '16:00', count: 950 },
      { period: '18:00', count: 620 },
    ],
    day: [
      { period: 'Jun 28', count: 320 },
      { period: 'Jun 29', count: 1300 },
      { period: 'Jun 30', count: 1270 },
    ],
    month: [
      { period: 'Jan', count: 1200 },
      { period: 'Feb', count: 2500 },
      { period: 'Mar', count: 4800 },
      { period: 'Apr', count: 8900 },
      { period: 'May', count: 13200 },
      { period: 'Jun', count: 31390 },
    ],
    year: [
      { period: '2024', count: 12000 },
      { period: '2025', count: 24000 },
      { period: '2026', count: 31390 },
    ]
  };

  const activeTrend = trendData?.[granularity] || defaultData[granularity];
  const chartData = (activeTrend || []).map((item: any) => ({
    period: item.period,
    count: item.count,
  }));

  const total = chartData.reduce((sum: number, d: any) => sum + d.count, 0);
  const peak = chartData.length ? Math.max(...chartData.map((d: any) => d.count)) : 0;
  const periodText = granularity === 'hour' ? 'Last 24 hours' : granularity === 'day' ? 'Last 30 days' : granularity === 'month' ? 'Last 12 months' : 'All time';

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <MdTrendingUp className="w-5 h-5 text-[#003471]" />
          <h3 className="font-semibold text-gray-800 text-sm">Application Submissions Trend</h3>
        </div>

        {/* Period filter buttons */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          {(['hour', 'day', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setGranularity(p)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${granularity === p
                  ? "bg-white text-[#003471] shadow-xs"
                  : "text-gray-500 hover:text-gray-700"
                }`}
            >
              {p === 'hour' ? 'Hourly' : p === 'day' ? 'Daily' : p === 'month' ? 'Monthly' : 'Yearly'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary row */}
      <div className="flex items-center gap-6 mb-4">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Total</p>
          <p className="text-xl font-bold text-gray-900">{total.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Peak</p>
          <p className="text-xl font-bold text-gray-900">{peak.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Period</p>
          <p className="text-sm font-medium text-gray-600">{periodText}</p>
        </div>
      </div>

      {/* Recharts AreaChart */}
      <div className="w-full h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#003471" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#003471" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <RechartsTooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm">
                    <p className="font-semibold text-gray-700 mb-1">{label}</p>
                    <p className="text-[#003471] font-bold">
                      {payload[0].value?.toLocaleString()}{" "}
                      <span className="font-normal text-gray-500">applications</span>
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#003471"
              strokeWidth={2}
              fill="url(#trendGradient)"
              dot={chartData.length <= 20 ? { r: 3, fill: "#003471", strokeWidth: 0 } : false}
              activeDot={{ r: 5, fill: "#003471" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* 3. StatusPieChart (Recharts Donut PieChart) */
function BpmsStatusPieCard({
  title,
  icon: Icon,
  iconColor,
  rows = [],
  colors = [],
}: {
  title: string;
  icon: any;
  iconColor: string;
  rows?: { status: string; count: number }[];
  colors: string[];
}) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  const chartData = rows.map((r) => ({
    name: r.status === 'evaluated' ? 'Evaluated' : r.status.replace(/_/g, ' '),
    value: r.count,
  }));

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && <Icon className={`w-5 h-5 ${iconColor}`} />}
          <h3 className="font-semibold text-gray-800 text-sm truncate">{title}</h3>
        </div>
        <a href="#view" className="text-xs font-semibold text-[#1f55ad] hover:underline">
          View more
        </a>
      </div>

      {chartData.length === 0 || total === 0 ? (
        <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
          No data available
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="w-full h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,.1)",
                    fontSize: "12px",
                  }}
                  formatter={(value: any) => [value?.toLocaleString(), "Count"]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="w-full mt-2 space-y-1.5 max-h-36 overflow-y-auto">
            {chartData.map((entry, i) => (
              <div key={entry.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: colors[i % colors.length] }}
                  />
                  <span className="text-gray-600 truncate capitalize">
                    {entry.name}
                  </span>
                </div>
                <span className="font-medium text-gray-800 ml-2">
                  {entry.value.toLocaleString()}
                  <span className="text-gray-400 ml-1 font-normal">
                    ({total > 0 ? ((entry.value / total) * 100).toFixed(0) : 0}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* 4. TopBarChart (Recharts Horizontal BarChart) */
function BpmsTopBarChartCard({
  title,
  items = [],
  color = "#3b82f6",
}: {
  title: string;
  items?: { name: string; count: number }[];
  color: string;
}) {
  const data = items.slice(0, 10).map((item) => ({
    name: item.name.length > 28 ? item.name.slice(0, 28) + "…" : item.name,
    fullName: item.name,
    value: item.count,
  }));

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold text-gray-800 text-sm">{title}</h3>
        <a href="#view" className="text-xs font-semibold text-[#1f55ad] hover:underline">
          View more
        </a>
      </div>

      {data.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
          No data available
        </div>
      ) : (
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} />
              <YAxis
                type="category"
                dataKey="name"
                width={160}
                tick={{ fontSize: 11, fill: "#6b7280" }}
              />
              <RechartsTooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,.1)",
                  fontSize: "12px",
                }}
                formatter={(value: any) => [value?.toLocaleString(), "Count"]}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullName || ""
                }
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                {data.map((_, i) => (
                  <Cell
                    key={i}
                    fill={color}
                    fillOpacity={1 - i * 0.07}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/* 5. RegionTreemap (Recharts Treemap) */
function BpmsRegionTreemap({ data = [] }: { data?: { regionCode: string; regionName: string; count: number; evaluatedCount?: number }[] }) {
  const COLORS = [
    "#003471", "#0052a3", "#1d6fb5", "#3b82f6", "#60a5fa",
    "#93c5fd", "#0e7490", "#0891b2", "#06b6d4", "#22d3ee",
    "#10b981", "#34d399", "#6366f1", "#8b5cf6", "#a78bfa",
    "#f59e0b", "#f97316",
  ];

  const treeData = data.map((d) => ({
    name: d.regionName,
    size: d.count,
    evaluatedCount: d.evaluatedCount || 0,
  }));

  const CustomContent = ({ x, y, width, height, name, value, index }: any) => {
    if (width < 4 || height < 4) return null;
    const showText = width > 50 && height > 30;

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={4}
          ry={4}
          fill={COLORS[index % COLORS.length]}
          stroke="#fff"
          strokeWidth={2}
        />
        {showText && (
          <>
            <text
              x={x + width / 2}
              y={y + height / 2 - 6}
              textAnchor="middle"
              fill="#fff"
              fontSize={11}
              fontWeight={600}
            >
              {name}
            </text>
            <text
              x={x + width / 2}
              y={y + height / 2 + 10}
              textAnchor="middle"
              fill="rgba(255,255,255,0.8)"
              fontSize={10}
            >
              {value?.toLocaleString()}
            </text>
          </>
        )}
      </g>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold text-gray-800 text-sm">Region Distribution</h3>
        <a href="#view" className="text-xs font-semibold text-[#1f55ad] hover:underline">
          View more
        </a>
      </div>

      {treeData.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
          No data available
        </div>
      ) : (
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={treeData}
              dataKey="size"
              nameKey="name"
              content={<CustomContent />}
            >
              <RechartsTooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const info = payload[0].payload;
                    return (
                      <div className="bg-white rounded-lg border border-gray-200 shadow-md p-2.5 text-xs space-y-0.5">
                        <p className="font-semibold text-gray-800 mb-1">{info.name}</p>
                        <p className="text-blue-600 font-medium">
                          Applications: <span className="font-bold">{info.size?.toLocaleString()}</span>
                        </p>
                        {info.evaluatedCount > 0 && (
                          <p className="text-emerald-600 font-medium">
                            Evaluated: <span className="font-bold">{info.evaluatedCount?.toLocaleString()}</span>
                          </p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </Treemap>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/* 6. SpecialGroupsChart (Recharts Vertical BarChart) */
function BpmsSpecialGroupsChartCard({ data = [] }: { data?: { label: string; count: number }[] }) {
  const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#6366f1", "#14b8a6"];

  const chartData = data.map((d) => ({
    name: d.label,
    value: d.count,
  }));

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold text-gray-800 text-sm">Special Groups</h3>
        <a href="#view" className="text-xs font-semibold text-[#1f55ad] hover:underline">
          View more
        </a>
      </div>

      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
          No data available
        </div>
      ) : (
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 5, right: 20, left: 0, bottom: 40 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "#6b7280" }}
                angle={-35}
                textAnchor="end"
                interval={0}
                height={60}
              />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} />
              <RechartsTooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgba(0,0,0,.1)",
                  fontSize: "12px",
                }}
                formatter={(value: any) => [value?.toLocaleString(), "Count"]}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={32}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/* 7. RegionProcessingAnalysisCard (Recharts BarChart & Filters) */
function BpmsRegionProcessingAnalysisCard({ regionProcessing }: { regionProcessing?: any }) {
  const [activeTimeframe, setActiveTimeframe] = React.useState<'all' | 'daily' | 'monthly' | 'yearly'>('all');
  const [viewMode, setViewMode] = React.useState<'graph' | 'table' | 'both'>('both');
  const [searchTerm, setSearchTerm] = React.useState('');

  const summary = regionProcessing?.nationalSummary || {
    avgDailyProcessing: 27.9,
    avgMonthlyProcessing: 586.8,
    totalYearlyProcessing: 22306,
  };

  const regions: BpmsRegionProcessingItem[] = regionProcessing?.regions || [];

  const filteredRegions = React.useMemo(() => {
    if (!searchTerm.trim()) return regions;
    const term = searchTerm.toLowerCase();
    return regions.filter(
      (r) =>
        r.regionName?.toLowerCase().includes(term) ||
        r.regionCodeShort?.toLowerCase().includes(term) ||
        String(r.regionCode).includes(term)
    );
  }, [regions, searchTerm]);

  const chartData = React.useMemo(() => {
    return filteredRegions.map((r) => {
      let mainValue = r.processedApplications;
      if (activeTimeframe === "daily") mainValue = r.daily.avgPerDay;
      else if (activeTimeframe === "monthly") mainValue = r.monthly.avgPerMonth;
      else if (activeTimeframe === "yearly") mainValue = r.yearly.avgPerYear;

      return {
        ...r,
        displayName: r.regionCodeShort || r.regionName,
        mainValue,
      };
    });
  }, [filteredRegions, activeTimeframe]);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden space-y-4">
      {/* Card Header */}
      <div className="px-6 py-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 text-[#003471] rounded-lg">
            <MdTimeline className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Region Application Processing Analysis
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Application processing volume and rate per day, month, and year across regions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Timeframe selector tabs */}
          <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-xl border border-gray-100">
            {[
              { id: 'all', label: 'All Metrics', icon: MdTimeline },
              { id: 'daily', label: 'Per Day', icon: MdToday },
              { id: 'monthly', label: 'Per Month', icon: MdDateRange },
              { id: 'yearly', label: 'Per Year', icon: MdCalendarToday },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTimeframe === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTimeframe(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${active
                      ? "bg-[#003471] text-white shadow-xs"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* View mode toggle */}
          <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-100">
            {[
              { id: 'graph', icon: MdBarChart, title: 'Graph View' },
              { id: 'table', icon: MdTableChart, title: 'Table View' },
              { id: 'both', icon: MdViewQuilt, title: 'Combined View' },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.title}
                  onClick={() => setViewMode(mode.id as any)}
                  className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${active
                      ? "bg-blue-50 border-blue-200 text-[#003471] font-semibold"
                      : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 space-y-6">
        {/* Summary Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-blue-50/60 border border-blue-100 rounded-lg p-4">
            <div className="flex items-center justify-between text-blue-900">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Daily Processing (Avg)
              </span>
              <MdToday className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-950 mt-1">
              {summary.avgDailyProcessing}{" "}
              <span className="text-xs font-normal text-blue-700">apps/day</span>
            </p>
            <p className="text-[11px] text-blue-600 mt-0.5">Average processing rate per region per day</p>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-4">
            <div className="flex items-center justify-between text-emerald-900">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Monthly Processing (Avg)
              </span>
              <MdDateRange className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-950 mt-1">
              {summary.avgMonthlyProcessing}{" "}
              <span className="text-xs font-normal text-emerald-700">apps/month</span>
            </p>
            <p className="text-[11px] text-emerald-600 mt-0.5">Average monthly volume per region</p>
          </div>

          <div className="bg-purple-50/60 border border-purple-100 rounded-lg p-4">
            <div className="flex items-center justify-between text-purple-900">
              <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                Yearly Processed Total
              </span>
              <MdCalendarToday className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-950 mt-1">
              {summary.totalYearlyProcessing?.toLocaleString()}{" "}
              <span className="text-xs font-normal text-purple-700">apps</span>
            </p>
            <p className="text-[11px] text-purple-600 mt-0.5">Total processed applications across regions</p>
          </div>
        </div>

        {/* Graph View */}
        {(viewMode === "graph" || viewMode === "both") && (
          <div className="bg-gray-50/50 border border-gray-100 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-800">
              Regional Processing Rate Comparison ({activeTimeframe.toUpperCase()})
            </h3>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis
                    dataKey="displayName"
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0]?.payload;
                      if (!d) return null;
                      return (
                        <div className="bg-white border border-gray-200 rounded-lg shadow-xl p-3 text-xs space-y-1 max-w-xs">
                          <div className="font-bold text-gray-900 border-b border-gray-100 pb-1">
                            {d.regionName} <span className="text-gray-400 font-normal">({d.regionCodeShort})</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
                            <div>
                              <span className="text-gray-400 block">Total Apps</span>
                              <span className="font-semibold text-gray-800">{d.totalApplications?.toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block">Processed</span>
                              <span className="font-semibold text-blue-700">{d.processedApplications?.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="mainValue" radius={[6, 6, 0, 0]}>
                    {chartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          activeTimeframe === "daily"
                            ? "#3b82f6"
                            : activeTimeframe === "monthly"
                              ? "#10b981"
                              : activeTimeframe === "yearly"
                                ? "#8b5cf6"
                                : "#003471"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Table View */}
        {(viewMode === "table" || viewMode === "both") && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <MdSearch className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search region..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#003471]"
                />
              </div>
              <span className="text-xs text-gray-500">
                Showing {filteredRegions.length} regions
              </span>
            </div>

            <div className="overflow-x-auto border border-gray-100 rounded-lg">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] font-semibold tracking-wider border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left">Region</th>
                    <th className="px-4 py-3 text-right">Total Apps</th>
                    <th className="px-4 py-3 text-right">Processed</th>
                    {(activeTimeframe === "all" || activeTimeframe === "daily") && (
                      <>
                        <th className="px-4 py-3 text-right">Avg / Day</th>
                        <th className="px-4 py-3 text-right">Today</th>
                        <th className="px-4 py-3 text-right">Peak Day</th>
                      </>
                    )}
                    {(activeTimeframe === "all" || activeTimeframe === "monthly") && (
                      <>
                        <th className="px-4 py-3 text-right">Avg / Month</th>
                        <th className="px-4 py-3 text-right">This Month</th>
                      </>
                    )}
                    {(activeTimeframe === "all" || activeTimeframe === "yearly") && (
                      <th className="px-4 py-3 text-right">Avg / Year</th>
                    )}
                    <th className="px-4 py-3 text-left">Processing Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredRegions.map((region) => {
                    const pctProcessed =
                      region.totalApplications > 0
                        ? Math.round(
                          (region.processedApplications / region.totalApplications) * 100
                        )
                        : 0;

                    return (
                      <tr key={region.regionCode} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-4 py-3 font-semibold text-gray-800">
                          <div>{region.regionName}</div>
                          <span className="text-[10px] text-gray-400 font-mono">
                            Code: {region.regionCodeShort}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right font-medium text-gray-700">
                          {region.totalApplications.toLocaleString()}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold text-blue-700">
                          {region.processedApplications.toLocaleString()}
                        </td>

                        {(activeTimeframe === "all" || activeTimeframe === "daily") && (
                          <>
                            <td className="px-4 py-3 text-right tabular-nums text-gray-700 font-medium">
                              {region.daily.avgPerDay}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                              {region.daily.todayProcessed}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-emerald-600 font-semibold">
                              {region.daily.maxPerDay}
                            </td>
                          </>
                        )}

                        {(activeTimeframe === "all" || activeTimeframe === "monthly") && (
                          <>
                            <td className="px-4 py-3 text-right tabular-nums text-gray-700 font-medium">
                              {region.monthly.avgPerMonth}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                              {region.monthly.currentMonthProcessed}
                            </td>
                          </>
                        )}

                        {(activeTimeframe === "all" || activeTimeframe === "yearly") && (
                          <td className="px-4 py-3 text-right tabular-nums text-purple-700 font-semibold">
                            {region.yearly.avgPerYear}
                          </td>
                        )}

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                                style={{ width: `${pctProcessed}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-medium text-gray-600 w-9 text-right">
                              {pctProcessed}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* 8. RegionSlotsTable */
function BpmsRegionSlotsTableCard({ regionSlots }: { regionSlots?: any }) {
  const calendar = regionSlots?.calendar || { academicYear: "2026-2027", semester: "1st Semester", status: "active" };
  const regions: BpmsRegionSlotItem[] = regionSlots?.regions || [];

  const totals = regions.reduce(
    (acc, r) => ({
      applicants: acc.applicants + r.applicants,
      submittedToRegion: acc.submittedToRegion + r.submittedToRegion,
      sendLimit: acc.sendLimit + r.sendLimit,
      totalSlots: acc.totalSlots + r.totalSlots,
    }),
    { applicants: 0, submittedToRegion: 0, sendLimit: 0, totalSlots: 0 }
  );

  const UtilBar = ({ value, max, colorClass = "bg-blue-500" }: any) => {
    if (!max || max <= 0) return <span className="text-xs text-gray-400">—</span>;
    const pct = Math.min((value / max) * 100, 100);
    const over = value > max;
    const barColor = over ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : colorClass;
    return (
      <div className="flex items-center gap-2 min-w-20">
        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`text-xs tabular-nums ${over ? "text-red-600 font-semibold" : "text-gray-500"}`}>
          {value.toLocaleString()}/{max.toLocaleString()}
        </span>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Region Applicants vs. Slots &amp; Send Limits
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {calendar.academicYear} · {calendar.semester}
            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-700 capitalize">
              {calendar.status}
            </span>
          </p>
        </div>
        <a href="#full" className="flex items-center gap-1.5 text-xs font-medium text-[#1f55ad] hover:underline">
          Full breakdown <MdOpenInNew className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs tracking-wide">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Region</th>
              <th className="px-4 py-3 text-right font-medium">Applicants</th>
              <th className="px-4 py-3 text-right font-medium">Under Review</th>
              <th className="px-4 py-3 font-medium">vs. Send Limit</th>
              <th className="px-4 py-3 font-medium">vs. Total Slots</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {regions.map((region) => (
              <tr key={region.regionCode} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-800 text-xs leading-tight block">
                    {region.regionName}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-gray-700 font-medium text-xs">
                  {region.applicants.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-gray-700 text-xs">
                  {region.submittedToRegion.toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <UtilBar value={region.submittedToRegion} max={region.sendLimit} colorClass="bg-blue-500" />
                </td>
                <td className="px-4 py-3">
                  <UtilBar value={region.submittedToRegion} max={region.totalSlots} colorClass="bg-green-500" />
                </td>
              </tr>
            ))}
          </tbody>
          {regions.length > 0 && (
            <tfoot className="bg-gray-50 border-t border-gray-200">
              <tr>
                <td className="px-4 py-2.5 text-xs font-semibold text-gray-600">
                  Total ({regions.length} regions)
                </td>
                <td className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 tabular-nums">
                  {totals.applicants.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 tabular-nums">
                  {totals.submittedToRegion.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-500">
                  Limit: {totals.sendLimit.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-500">
                  Slots: {totals.totalSlots.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

/* ==========================================
   e-Agenda Full Dashboard View (with OCC filtering)
   ========================================== */
function EAgendaDashboardView({
  data,
  onExportCsv,
}: {
  data: DashboardMockData;
  onExportCsv: () => void;
}) {
  const eAgendaData = data.eAgendaData;
  const [selectedOcc, setSelectedOcc] = React.useState<string>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'pending' | 'uploaded'>('all');
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 10;

  const handleOccSelect = (occ: string) => {
    setSelectedOcc((prev) => (prev === occ ? 'ALL' : occ));
    setCurrentPage(1);
  };

  // Compute filtered dashboard metrics (KPIs, charts, compliance summary table, quarterly breakdown)
  const viewState = React.useMemo(() => {
    if (!eAgendaData || selectedOcc === 'ALL') {
      const totalScheduled = eAgendaData?.summary.totalRegularScheduled || 0;
      const totalUploaded = eAgendaData?.summary.totalRegularUploaded || 0;
      const totalPending = eAgendaData?.summary.totalRegularPending || 0;
      const complianceRate = eAgendaData?.summary.overallComplianceRate || 0;
      const activeSucs = eAgendaData?.summary.activeSucs || 0;

      return {
        activeSucs,
        totalScheduled,
        totalUploaded,
        totalPending,
        complianceRate,
        charts: data.charts,
        regularMeetings: eAgendaData?.regularMeetings || [],
        specialMeetings: eAgendaData?.specialMeetings || [],
        occLabel: eAgendaData?.occCode || 'ALL',
        selectedLeader: null as (typeof eAgendaData extends undefined ? never : NonNullable<typeof eAgendaData>['leadership'][number]) | null,
      };
    }

    const occSucs = eAgendaData.sucs.filter((s) => s.occCode === selectedOcc);
    const leader = eAgendaData.leadership.find((l) => l.occCode === selectedOcc) || null;
    const activeSucs = leader ? leader.activeSucsCount : occSucs.length;

    const buildMeetingStat = (
      kind: 'regular' | 'special',
      meetingKey: string,
      field: 'agenda' | 'minutes'
    ) => {
      const uploadedSucs: string[] = [];
      const pendingSucs: string[] = [];
      occSucs.forEach((s) => {
        const status = s.compliance?.[kind]?.[meetingKey]?.[field];
        const tag = s.abbreviation || s.sucName;
        if (status === 'Uploaded') uploadedSucs.push(tag);
        else if (status === 'Pending') pendingSucs.push(tag);
      });
      const uploaded = uploadedSucs.length;
      const pending = pendingSucs.length;
      const scheduled = uploaded + pending;
      const complianceRate = scheduled > 0 ? Math.round((uploaded / scheduled) * 100) : 100;
      return { scheduled, uploaded, pending, complianceRate, uploadedSucs, pendingSucs };
    };

    const regularMeetings = eAgendaData.regularMeetings.map((m) => ({
      ...m,
      agendas: buildMeetingStat('regular', m.key, 'agenda'),
      minutes: buildMeetingStat('regular', m.key, 'minutes'),
    }));

    const specialMeetings = eAgendaData.specialMeetings.map((m) => ({
      ...m,
      agendas: buildMeetingStat('special', m.key, 'agenda'),
      minutes: buildMeetingStat('special', m.key, 'minutes'),
    }));

    const totalScheduled = regularMeetings.reduce((acc, m) => acc + m.agendas.scheduled, 0);
    const totalUploaded = regularMeetings.reduce((acc, m) => acc + m.agendas.uploaded, 0);
    const totalPending = regularMeetings.reduce((acc, m) => acc + m.agendas.pending, 0);
    const complianceRate = totalScheduled > 0 ? Math.round((totalUploaded / totalScheduled) * 100) : 100;

    const charts: ChartData[] = [];
    if (regularMeetings.length > 0) {
      const qLabels = regularMeetings.map((m) => `${m.key} Qtr`);
      charts.push({
        title: 'Regular Board Meetings — Agendas by Quarter',
        type: 'bar',
        labels: qLabels,
        datasets: [
          { label: 'Uploaded', data: regularMeetings.map((m) => m.agendas.uploaded), color: '#10b981' },
          { label: 'Pending', data: regularMeetings.map((m) => m.agendas.pending), color: '#f59e0b' },
        ],
      });
      charts.push({
        title: 'Regular Board Meetings — Minutes by Quarter',
        type: 'bar',
        labels: qLabels,
        datasets: [
          { label: 'Uploaded', data: regularMeetings.map((m) => m.minutes.uploaded), color: '#6366f1' },
          { label: 'Pending', data: regularMeetings.map((m) => m.minutes.pending), color: '#f43f5e' },
        ],
      });
    }

    charts.push({
      title: 'Overall Regular Agenda Compliance',
      type: 'pie',
      labels: ['Uploaded', 'Pending'],
      datasets: [{ label: 'Submissions', data: [totalUploaded, totalPending] }],
    });

    if (specialMeetings.length > 0) {
      charts.push({
        title: 'Special Board Meetings Compliance',
        type: 'bar',
        labels: specialMeetings.map((m) => `${m.key} Special`),
        datasets: [
          { label: 'Agendas Uploaded', data: specialMeetings.map((m) => m.agendas.uploaded), color: '#10b981' },
          { label: 'Minutes Uploaded', data: specialMeetings.map((m) => m.minutes.uploaded), color: '#6366f1' },
          { label: 'Pending (Total)', data: specialMeetings.map((m) => m.agendas.pending + m.minutes.pending), color: '#f59e0b' },
        ],
      });
    }

    return {
      activeSucs,
      totalScheduled,
      totalUploaded,
      totalPending,
      complianceRate,
      charts,
      regularMeetings,
      specialMeetings,
      occLabel: selectedOcc,
      selectedLeader: leader,
    };
  }, [data, eAgendaData, selectedOcc]);

  const REGION_META: Record<string, { order: number; label: string }> = React.useMemo(() => ({
    '1': { order: 1, label: 'Region I' },
    '2': { order: 2, label: 'Region II' },
    '3': { order: 3, label: 'Region III' },
    '4': { order: 4, label: 'Region IV-A' },
    '4A': { order: 4, label: 'Region IV-A' },
    'IV-A': { order: 4, label: 'Region IV-A' },
    'CALABARZON': { order: 4, label: 'Region IV-A' },
    '4B': { order: 5, label: 'Region IV-B (MIMAROPA)' },
    'IV-B': { order: 5, label: 'Region IV-B (MIMAROPA)' },
    'MIMAROPA': { order: 5, label: 'Region IV-B (MIMAROPA)' },
    '5': { order: 6, label: 'Region V' },
    '6': { order: 7, label: 'Region VI' },
    '7': { order: 8, label: 'Region VII' },
    '8': { order: 9, label: 'Region VIII' },
    '9': { order: 10, label: 'Region IX' },
    '10': { order: 11, label: 'Region X' },
    '11': { order: 12, label: 'Region XI' },
    '12': { order: 13, label: 'Region XII' },
    '13': { order: 14, label: 'Region XIII (Caraga)' },
    'CARAGA': { order: 14, label: 'Region XIII (Caraga)' },
    'NCR': { order: 15, label: 'NCR' },
    'CAR': { order: 16, label: 'CAR' },
    'BARMM': { order: 17, label: 'BARMM' },
    'NIR': { order: 18, label: 'NIR' },
  }), []);

  const getRegionInfo = React.useCallback((region: string) => {
    const key = (region || '').trim().toUpperCase();
    return REGION_META[key] || { order: 99, label: region || '—' };
  }, [REGION_META]);

  const filteredSucs = React.useMemo(() => {
    if (!eAgendaData) return [];
    const q = searchQuery.trim().toLowerCase();
    return eAgendaData.sucs
      .filter((s) => {
        if (selectedOcc !== 'ALL' && s.occCode !== selectedOcc) return false;
        if (statusFilter !== 'all') {
          const regularEntries = Object.values(s.compliance?.regular || {});
          const hasPending = regularEntries.some((r) => r.agenda === 'Pending' || r.minutes === 'Pending');
          const hasUploaded = regularEntries.some((r) => r.agenda === 'Uploaded' || r.minutes === 'Uploaded');
          if (statusFilter === 'pending' && !hasPending) return false;
          if (statusFilter === 'uploaded' && !hasUploaded) return false;
        }
        if (!q) return true;
        const regionLabel = getRegionInfo(s.region).label.toLowerCase();
        return (
          s.sucName.toLowerCase().includes(q) ||
          s.abbreviation.toLowerCase().includes(q) ||
          s.president.toLowerCase().includes(q) ||
          s.region.toLowerCase().includes(q) ||
          regionLabel.includes(q) ||
          s.chedOfficial.toLowerCase().includes(q) ||
          s.occCode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const orderDiff = getRegionInfo(a.region).order - getRegionInfo(b.region).order;
        if (orderDiff !== 0) return orderDiff;
        return a.sucName.localeCompare(b.sucName);
      });
  }, [eAgendaData, selectedOcc, searchQuery, statusFilter, getRegionInfo]);

  const totalPages = Math.max(1, Math.ceil(filteredSucs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSucs = filteredSucs.slice((safePage - 1) * pageSize, safePage * pageSize);

  const getInitials = (name: string) => {
    const cleaned = name.replace(/^(Commissioner|Chairperson|Dr\.|Supt\.)\s+/i, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'CH';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getRateColor = (rate: number, scheduled: number) => {
    if (scheduled === 0) return { bar: 'bg-zinc-300', badge: 'bg-zinc-100 text-zinc-500' };
    if (rate >= 90) return { bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' };
    if (rate >= 70) return { bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border border-amber-200/70' };
    return { bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 border border-rose-200/70' };
  };

  const renderBadge = (status: string, shortLabel: string) => {
    if (status === 'Uploaded') {
      return (
        <span
          title={`${shortLabel === 'A' ? 'Agenda' : 'Minutes'}: Uploaded`}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80"
        >
          <span>{shortLabel}</span>
          <span className="text-emerald-600">✓</span>
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span
          title={`${shortLabel === 'A' ? 'Agenda' : 'Minutes'}: Pending`}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80"
        >
          <span>{shortLabel}</span>
          <span className="text-amber-600">!</span>
        </span>
      );
    }
    return (
      <span
        title={`${shortLabel === 'A' ? 'Agenda' : 'Minutes'}: No Schedule`}
        className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-zinc-50 text-zinc-400 border border-zinc-200/60"
      >
        {shortLabel} –
      </span>
    );
  };

  const totalAllSucs = eAgendaData?.summary.activeSucs || 1;
  const donutData = [
    { name: 'Uploaded', value: viewState.totalUploaded, color: '#10b981' },
    { name: 'Pending', value: viewState.totalPending, color: '#f59e0b' },
  ];
  const hasDonutData = viewState.totalUploaded + viewState.totalPending > 0;
  const meetingRows = [
    ...viewState.regularMeetings.map((m) => ({
      id: `reg-${m.key}`,
      type: 'Regular' as const,
      title: `${m.key} Quarter`,
      period: m.monthRange || 'Regular Board Meeting',
      agendas: m.agendas,
      minutes: m.minutes,
    })),
    ...viewState.specialMeetings.map((m) => ({
      id: `spec-${m.key}`,
      type: 'Special' as const,
      title: `${m.key} Special`,
      period: 'Special Board Meeting',
      agendas: m.agendas,
      minutes: m.minutes,
    })),
  ];

  const startEntry = filteredSucs.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endEntry = Math.min(safePage * pageSize, filteredSucs.length);

  return (
    <div className="space-y-6">
      {/* Executive Scope Header Bar */}
      {eAgendaData && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <Calendar className="h-4 w-4 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wide">
                  CY {eAgendaData.year} Board Meetings & Compliance
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 font-bold text-[10px] uppercase tracking-wider">
                  {viewState.occLabel === 'ALL' ? 'All CHED Offices' : viewState.occLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-300/80 mt-0.5">
                {viewState.selectedLeader
                  ? `Viewing ${viewState.selectedLeader.chedOfficial} (${viewState.selectedLeader.section})`
                  : 'Consolidated Regular & Special Board Meetings across all State Universities and Colleges'}
              </p>
            </div>
          </div>
          {selectedOcc !== 'ALL' && (
            <button
              type="button"
              onClick={() => {
                setSelectedOcc('ALL');
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white transition-all cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      )}

      {/* Row 1 (Top): SUC Leadership Mapping — Single Horizontal Row */}
      {eAgendaData && eAgendaData.leadership.length > 0 && (
        <div className="rounded-2xl p-6 bg-white border border-zinc-200/70 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  SUC Leadership Mapping
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Select a CHED official to dynamically filter all KPIs, charts, and tables below
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedOcc('ALL');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                selectedOcc === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              All Officials ({eAgendaData.summary.activeSucs})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {eAgendaData.leadership.map((leader) => {
              const isSelected = selectedOcc === leader.occCode;
              const isChair = leader.section.toLowerCase().includes('chair');
              const sharePct = Math.round((leader.activeSucsCount / totalAllSucs) * 100);

              return (
                <button
                  key={leader.occCode}
                  type="button"
                  onClick={() => handleOccSelect(leader.occCode)}
                  className={`group relative text-left rounded-xl p-4 border transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden ${
                    isSelected
                      ? 'border-indigo-500 bg-gradient-to-b from-indigo-50/80 to-white shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                      : 'border-zinc-200/80 bg-white hover:border-indigo-300 hover:shadow-sm'
                  }`}
                >
                  {/* Top Accent Strip */}
                  <div
                    className={`absolute top-0 left-0 right-0 h-1 transition-all ${
                      isSelected
                        ? 'bg-indigo-600'
                        : isChair
                          ? 'bg-amber-400/80 group-hover:bg-amber-500'
                          : 'bg-zinc-200/80 group-hover:bg-indigo-400'
                    }`}
                  />

                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-7 w-7 rounded-lg text-[10px] font-bold flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : isChair
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700 group-hover:bg-indigo-50 group-hover:text-indigo-700'
                          }`}
                        >
                          {getInitials(leader.chedOfficial)}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          {leader.occCode}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isChair
                            ? 'bg-amber-50 text-amber-700'
                            : 'text-zinc-400'
                        }`}
                      >
                        {leader.section}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-zinc-900 leading-snug line-clamp-2 min-h-[2rem]">
                      {leader.chedOfficial}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-zinc-100 space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[10px] text-zinc-500 font-medium">Assigned SUCs</span>
                      <span className="text-base font-extrabold text-zinc-950 tabular-nums">
                        {leader.activeSucsCount}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isSelected ? 'bg-indigo-600' : isChair ? 'bg-amber-400' : 'bg-indigo-400/75'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(8, sharePct * 3))}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 2: Executive KPI Cards directly below SUC Leadership Mapping */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Active SUCs */}
        <div className="rounded-2xl p-5 bg-white border border-zinc-200/70 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Active SUCs
            </span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
              <GraduationCap className="h-4 w-4 text-indigo-600" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
              {viewState.activeSucs.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-zinc-400">institutions</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">
              {selectedOcc === 'ALL' ? `Across ${eAgendaData?.leadership.length || 5} CHED offices` : `Assigned to ${selectedOcc}`}
            </span>
            <span className="font-semibold text-indigo-600">Active</span>
          </div>
        </div>

        {/* KPI 2: Regular Agendas Uploaded */}
        <div className="rounded-2xl p-5 bg-white border border-zinc-200/70 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Regular Agendas Uploaded
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
              <FileText className="h-4 w-4 text-emerald-600" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
              {viewState.totalUploaded}
            </span>
            <span className="text-lg font-bold text-zinc-400 tabular-nums">
              / {viewState.totalScheduled}
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="w-full h-1.5 rounded-full bg-zinc-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{
                  width: `${viewState.totalScheduled > 0 ? Math.round((viewState.totalUploaded / viewState.totalScheduled) * 100) : 0}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span>Scheduled regular meetings</span>
              <span className="font-semibold text-emerald-700">
                {viewState.totalScheduled > 0 ? `${Math.round((viewState.totalUploaded / viewState.totalScheduled) * 100)}%` : 'No schedule'}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Pending Submissions */}
        <div className="rounded-2xl p-5 bg-white border border-zinc-200/70 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Pending Submissions
            </span>
            <div
              className={`h-9 w-9 rounded-xl border flex items-center justify-center ${
                viewState.totalPending > 0
                  ? 'bg-amber-50 border-amber-100'
                  : 'bg-emerald-50 border-emerald-100'
              }`}
            >
              {viewState.totalPending > 0 ? (
                <Clock className="h-4 w-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
              {viewState.totalPending.toLocaleString()}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                viewState.totalPending > 0
                  ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
              }`}
            >
              {viewState.totalPending > 0 ? 'Action needed' : 'All clear'}
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500">
            <span>Unuploaded regular agendas</span>
            <span className="font-semibold text-zinc-700 tabular-nums">
              {viewState.totalScheduled > 0
                ? `${Math.round((viewState.totalPending / viewState.totalScheduled) * 100)}% of total`
                : '0%'}
            </span>
          </div>
        </div>

        {/* KPI 4: Overall Compliance Rate */}
        <div className="rounded-2xl p-5 bg-white border border-zinc-200/70 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              Overall Compliance Rate
            </span>
            <div className="h-9 w-9 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center">
              <Award className="h-4 w-4 text-violet-600" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
              {viewState.complianceRate}%
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                getRateColor(viewState.complianceRate, viewState.totalScheduled).badge
              }`}
            >
              {viewState.totalScheduled === 0
                ? 'No schedule'
                : viewState.complianceRate >= 90
                  ? 'On Track'
                  : viewState.complianceRate >= 70
                    ? 'Moderate'
                    : 'Needs Focus'}
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="w-full h-1.5 rounded-full bg-zinc-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  getRateColor(viewState.complianceRate, viewState.totalScheduled).bar
                }`}
                style={{ width: `${viewState.totalScheduled > 0 ? viewState.complianceRate : 0}%` }}
              />
            </div>
            <div className="text-[11px] text-zinc-500">
              Regular board agenda submission rate
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Regular Agendas & Regular Minutes Charts side-by-side */}
      {viewState.charts.length >= 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartRenderer data={viewState.charts[0]} />
          <ChartRenderer data={viewState.charts[1]} />
        </div>
      )}

      {/* Row 4: Polished Board Meetings Compliance Summary (2/3) & Semantic Compliance Donut (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl p-6 bg-white border border-zinc-200/70 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Board Meetings Compliance Summary
                {selectedOcc !== 'ALL' ? ` — ${selectedOcc}` : ''}
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                All Regular (Q1–Q4) & Special Board Meetings submission rates
              </p>
            </div>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/80 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 px-3 rounded-l-lg">Meeting</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3">Agendas</th>
                  <th className="py-2.5 px-3">Agenda Rate</th>
                  <th className="py-2.5 px-3">Minutes</th>
                  <th className="py-2.5 px-3 rounded-r-lg">Minutes Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {meetingRows.map((row) => {
                  const agendaStyle = getRateColor(row.agendas.complianceRate, row.agendas.scheduled);
                  const minutesStyle = getRateColor(row.minutes.complianceRate, row.minutes.scheduled);
                  return (
                    <tr key={row.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              row.type === 'Regular'
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-violet-50 text-violet-700'
                            }`}
                          >
                            {row.type}
                          </span>
                          <span className="font-semibold text-zinc-900">{row.title}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-zinc-500 text-[11px] whitespace-nowrap">
                        {row.period}
                      </td>
                      <td className="py-3 px-3 font-semibold text-zinc-800 tabular-nums whitespace-nowrap">
                        {row.agendas.uploaded}{' '}
                        <span className="text-zinc-400 font-normal">/ {row.agendas.scheduled}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-1.5 rounded-full bg-zinc-100 overflow-hidden hidden sm:block">
                            <div
                              className={`h-full rounded-full ${agendaStyle.bar}`}
                              style={{ width: `${row.agendas.scheduled > 0 ? row.agendas.complianceRate : 0}%` }}
                            />
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${agendaStyle.badge}`}>
                            {row.agendas.scheduled > 0 ? `${row.agendas.complianceRate}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-zinc-800 tabular-nums whitespace-nowrap">
                        {row.minutes.uploaded}{' '}
                        <span className="text-zinc-400 font-normal">/ {row.minutes.scheduled}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-1.5 rounded-full bg-zinc-100 overflow-hidden hidden sm:block">
                            <div
                              className={`h-full rounded-full ${minutesStyle.bar}`}
                              style={{ width: `${row.minutes.scheduled > 0 ? row.minutes.complianceRate : 0}%` }}
                            />
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${minutesStyle.badge}`}>
                            {row.minutes.scheduled > 0 ? `${row.minutes.complianceRate}%` : '—'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Semantic Overall Regular Agenda Compliance Donut */}
        <div className="lg:col-span-1 rounded-2xl p-6 bg-white border border-zinc-200/70 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
              Overall Regular Agenda Compliance
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Uploaded vs. Pending submissions
            </p>
          </div>

          <div className="relative h-52 w-full my-2 flex items-center justify-center">
            {hasDonutData ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e4e4e7',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-extrabold text-zinc-950 tabular-nums">
                    {viewState.complianceRate}%
                  </span>
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                    Complied
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center space-y-1">
                <div className="text-2xl font-bold text-zinc-300">—</div>
                <p className="text-xs text-zinc-400">No scheduled meetings</p>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-zinc-100">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-semibold text-zinc-700">Uploaded</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-bold text-zinc-900">{viewState.totalUploaded}</span>
                <span className="text-[11px] text-emerald-600 font-semibold">
                  {viewState.totalScheduled > 0 ? `${Math.round((viewState.totalUploaded / viewState.totalScheduled) * 100)}%` : '0%'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="font-semibold text-zinc-700">Pending</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-bold text-zinc-900">{viewState.totalPending}</span>
                <span className="text-[11px] text-amber-600 font-semibold">
                  {viewState.totalScheduled > 0 ? `${Math.round((viewState.totalPending / viewState.totalScheduled) * 100)}%` : '0%'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 5: Pending SUCs Breakdown & Special Board Meetings Chart */}
      {eAgendaData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl p-6 bg-white border border-zinc-200/70 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                  Pending SUC Submissions by Quarter
                  {selectedOcc !== 'ALL' ? ` — ${selectedOcc}` : ''}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  SUCs with pending Agenda or Minutes uploads for Regular Board Meetings
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {viewState.regularMeetings.map((q) => {
                const isAgendaComplete = q.agendas.pending === 0 && q.agendas.scheduled > 0;
                const agendaStyle = getRateColor(q.agendas.complianceRate, q.agendas.scheduled);
                return (
                  <div
                    key={q.key}
                    className={`rounded-xl border border-zinc-200/70 bg-zinc-50/40 p-4 space-y-3 border-l-4 ${
                      q.agendas.scheduled === 0
                        ? 'border-l-zinc-300'
                        : isAgendaComplete
                          ? 'border-l-emerald-500'
                          : 'border-l-amber-500'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-zinc-900">{q.label}</div>
                        {q.monthRange && (
                          <div className="text-[10px] text-zinc-500 font-medium">{q.monthRange}</div>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${agendaStyle.badge}`}>
                        {q.agendas.scheduled > 0 ? `${q.agendas.complianceRate}% Agendas` : 'No schedule'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <span>Pending Agendas</span>
                        <span className="tabular-nums text-zinc-700">{q.agendas.pending}</span>
                      </div>
                      {q.agendas.pendingSucs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {q.agendas.pendingSucs.map((suc) => (
                            <span
                              key={suc}
                              className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-semibold"
                            >
                              {suc}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{q.agendas.scheduled > 0 ? 'All SUCs complied' : 'No scheduled meetings'}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-zinc-200/60">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <span>Pending Minutes</span>
                        <span className="tabular-nums text-zinc-700">
                          {q.minutes.pending} ({q.minutes.scheduled > 0 ? `${q.minutes.complianceRate}%` : '—'})
                        </span>
                      </div>
                      {q.minutes.pendingSucs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {q.minutes.pendingSucs.map((suc) => (
                            <span
                              key={suc}
                              className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200/80 text-rose-700 text-[10px] font-semibold"
                            >
                              {suc}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{q.minutes.scheduled > 0 ? 'All SUCs complied' : 'No scheduled meetings'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {viewState.charts.length >= 4 && (
            <div className="lg:col-span-1 flex flex-col h-full">
              <ChartRenderer data={viewState.charts[3]} />
            </div>
          )}
        </div>
      )}

      {/* Row 6: Searchable SUC Leadership & Compliance Directory */}
      {eAgendaData && eAgendaData.sucs.length > 0 && (
        <div className="rounded-2xl p-6 bg-white border border-zinc-200/70 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                SUC Leadership & Compliance Directory
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Showing {startEntry}–{endEntry} of {filteredSucs.length} SUCs
                {selectedOcc !== 'ALL' ? ` • Filtered by ${selectedOcc}` : ''} • Ordered Region I to NIR
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-zinc-100 p-0.5">
                {([
                  { key: 'all', label: 'All' },
                  { key: 'uploaded', label: 'With Uploads' },
                  { key: 'pending', label: 'With Pending' },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.key);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-white text-indigo-600 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search SUC, president, region..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-zinc-200 bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 w-60 transition-all"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/80 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 px-3 rounded-l-lg">SUC</th>
                  <th className="py-2.5 px-3">Region</th>
                  <th className="py-2.5 px-3">President</th>
                  <th className="py-2.5 px-3">CHED Official</th>
                  <th className="py-2.5 px-3">Q1</th>
                  <th className="py-2.5 px-3">Q2</th>
                  <th className="py-2.5 px-3">Q3</th>
                  <th className="py-2.5 px-3 rounded-r-lg">Q4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {paginatedSucs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-zinc-400 text-xs">
                      No matching SUCs found.
                    </td>
                  </tr>
                ) : (
                  paginatedSucs.map((s, idx) => (
                    <tr key={`${s.sucName}-${s.abbreviation}-${idx}`} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-zinc-900 leading-snug">{s.sucName}</div>
                        {s.abbreviation && (
                          <div className="text-[10px] font-bold text-indigo-600 mt-0.5">{s.abbreviation}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          {getRegionInfo(s.region).label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-zinc-700">
                        {s.president || <span className="text-zinc-400 italic">Not listed</span>}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-block px-1.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold mr-1.5">
                          {s.occCode}
                        </span>
                        <span className="text-zinc-600 text-[11px]">{s.chedOfficial}</span>
                      </td>
                      {(['1st', '2nd', '3rd', '4th'] as const).map((q) => {
                        const qComp = s.compliance?.regular?.[q];
                        return (
                          <td key={q} className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              {renderBadge(qComp?.agenda || 'No Schedule', 'A')}
                              {renderBadge(qComp?.minutes || 'No Schedule', 'M')}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 text-[11px] text-zinc-500">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-zinc-600">Legend:</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> A/M ✓ Uploaded
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> A/M ! Pending
              </span>
              <span className="inline-flex items-center gap-1 text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-zinc-300" /> A/M – No Schedule
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-zinc-50 transition-colors"
              >
                Previous
              </button>
              <span className="font-semibold text-zinc-700 tabular-nums px-1">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-zinc-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


