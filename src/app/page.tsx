'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Office, System, DashboardMockData, KPI, ChartData, TableData } from '../types';
import { DEFAULT_OFFICES } from '../config/defaultData';
import { isTasPayload, parseTasPayload } from '../lib/tas';
import Navbar from '../components/Navbar';
import DashboardView from '../components/DashboardView';
import { Network, RefreshCw } from 'lucide-react';

// Helper to align trends and fill in gaps
const alignTrends = (
  appsTrends: { count: number; period: string }[] | undefined,
  evalsTrends: { count: number; period: string }[] | undefined,
  granularity: 'day' | 'month' | 'year'
) => {
  const appsMap = new Map<string, number>();
  const evalsMap = new Map<string, number>();
  const allPeriodsSet = new Set<string>();

  appsTrends?.forEach(t => {
    if (t.period) {
      appsMap.set(t.period, t.count || 0);
      allPeriodsSet.add(t.period);
    }
  });

  evalsTrends?.forEach(t => {
    if (t.period) {
      evalsMap.set(t.period, t.count || 0);
      allPeriodsSet.add(t.period);
    }
  });

  let sortedPeriods: string[] = [];

  if (granularity === 'day') {
    // Generate exactly the last 30 days based on the max date in the dataset
    let maxDate = new Date();
    if (allPeriodsSet.size > 0) {
      // Find the maximum date string (lexicographical sort works for YYYY-MM-DD format)
      const maxDateStr = Array.from(allPeriodsSet).sort().pop();
      if (maxDateStr && /^\d{4}-\d{2}-\d{2}$/.test(maxDateStr)) {
        const [yyyy, mm, dd] = maxDateStr.split('-').map(Number);
        maxDate = new Date(yyyy, mm - 1, dd);
      }
    }
    
    // Generate the last 30 days (inclusive of maxDate)
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dates.push(`${yyyy}-${mm}-${dd}`);
    }
    sortedPeriods = dates;
  } else {
    // For month and year, sort chronologically
    sortedPeriods = Array.from(allPeriodsSet).sort((a, b) => a.localeCompare(b));
  }

  // Create aligned datasets
  const appsData = sortedPeriods.map(p => appsMap.get(p) || 0);
  const evalsData = sortedPeriods.map(p => evalsMap.get(p) || 0);

  return {
    labels: sortedPeriods,
    datasets: [
      { label: 'Applications', data: appsData, color: '#6366f1' },
      { label: 'Initially Accepted', data: evalsData, color: '#10b981' }
    ]
  };
};

export default function Home() {
  const offices = DEFAULT_OFFICES;
  const [activeOfficeId, setActiveOfficeId] = useState<string>(
    DEFAULT_OFFICES.length > 0 ? DEFAULT_OFFICES[0].id : ''
  );
  const [activeSystemId, setActiveSystemId] = useState<string>(
    DEFAULT_OFFICES.length > 0 && DEFAULT_OFFICES[0].systems.length > 0
      ? DEFAULT_OFFICES[0].systems[0].id
      : ''
  );
  
  // Dashboard view states
  const [resolvedData, setResolvedData] = useState<DashboardMockData | null>(null);
  // Which system resolvedData belongs to, so one system's data is never rendered as another's
  const [dataSystemId, setDataSystemId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Interactive filters state for BPMSP Portal
  const [filters, setFilters] = useState({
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

  // Find active office & system objects
  const activeOffice = offices.find(o => o.id === activeOfficeId);
  const activeSystem = activeOffice?.systems.find(s => s.id === activeSystemId);

  // Helper to format values for generic parser
  const formatCompact = (value: number): string => {
    if (value >= 1e9) return `${(value / 1e9).toFixed(0)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(0)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(0)}k`;
    return Math.round(value).toString();
  };

  // Smart generic JSON parser to convert external APIs into dashboard widgets
  const parsePayload = useCallback((payload: unknown, fallback: DashboardMockData): DashboardMockData => {
    if (!payload) return fallback;

    const payloadObj = payload as Record<string, unknown>;

    // Case 7: e-Agenda Public Analytics Payload
    if (
      payloadObj &&
      typeof payloadObj === 'object' &&
      'summary' in payloadObj &&
      'regularBoardMeetings' in payloadObj
    ) {
      const summary = (payloadObj.summary || {}) as any;
      const regularObj = (payloadObj.regularBoardMeetings || {}) as Record<string, any>;
      const specialObj = (payloadObj.specialBoardMeetings || {}) as Record<string, any>;

      const normalizeStat = (stat: any) => ({
        scheduled: Number(stat?.scheduled || 0),
        uploaded: Number(stat?.uploaded || 0),
        pending: Number(stat?.pending || 0),
        complianceRate: Number(stat?.complianceRate || 0),
        uploadedSucs: Array.isArray(stat?.uploadedSucs) ? Array.from(new Set<string>(stat.uploadedSucs.map(String))) : [],
        pendingSucs: Array.isArray(stat?.pendingSucs) ? Array.from(new Set<string>(stat.pendingSucs.map(String))) : [],
      });

      const regularOrder = ['1st', '2nd', '3rd', '4th'];
      const regularKeys = [
        ...regularOrder.filter(k => k in regularObj),
        ...Object.keys(regularObj).filter(k => !regularOrder.includes(k)),
      ];

      const regularMeetings = regularKeys.map(key => {
        const entry = regularObj[key] || {};
        return {
          key,
          label: `${key} Quarter`,
          monthRange: entry.monthRange || '',
          agendas: normalizeStat(entry.agendas),
          minutes: normalizeStat(entry.minutes),
        };
      });

      const specialKeys = Object.keys(specialObj);
      const specialMeetings = specialKeys.map(key => {
        const entry = specialObj[key] || {};
        return {
          key,
          label: `${key} Special Meeting`,
          agendas: normalizeStat(entry.agendas),
          minutes: normalizeStat(entry.minutes),
        };
      });

      // 1. KPI Cards
      const activeSucs = Number(summary.activeSucs || 0);
      const totalScheduled = Number(summary.totalRegularScheduled || 0);
      const totalUploaded = Number(summary.totalRegularUploaded || 0);
      const totalPending = Number(summary.totalRegularPending || 0);
      const complianceRate = Number(summary.overallComplianceRate || 0);

      const kpis: KPI[] = [
        { label: 'Active SUCs', value: activeSucs.toLocaleString(), change: 0, trend: 'neutral' },
        { label: 'Regular Agendas Uploaded', value: `${totalUploaded} / ${totalScheduled}`, change: 0, trend: 'neutral' },
        { label: 'Pending Submissions', value: totalPending.toLocaleString(), change: 0, trend: 'neutral' },
        { label: 'Overall Compliance Rate', value: `${complianceRate}%`, change: 0, trend: 'neutral' },
      ];

      // 2. Charts
      const charts: ChartData[] = [];

      if (regularMeetings.length > 0) {
        const qLabels = regularMeetings.map(m => `${m.key} Qtr`);
        charts.push({
          title: 'Regular Board Meetings — Agendas by Quarter',
          type: 'bar',
          labels: qLabels,
          datasets: [
            { label: 'Uploaded', data: regularMeetings.map(m => m.agendas.uploaded), color: '#10b981' },
            { label: 'Pending', data: regularMeetings.map(m => m.agendas.pending), color: '#f59e0b' },
          ],
        });

        charts.push({
          title: 'Regular Board Meetings — Minutes by Quarter',
          type: 'bar',
          labels: qLabels,
          datasets: [
            { label: 'Uploaded', data: regularMeetings.map(m => m.minutes.uploaded), color: '#6366f1' },
            { label: 'Pending', data: regularMeetings.map(m => m.minutes.pending), color: '#f43f5e' },
          ],
        });
      }

      charts.push({
        title: 'Overall Regular Agenda Compliance',
        type: 'pie',
        labels: ['Uploaded', 'Pending'],
        datasets: [
          { label: 'Submissions', data: [totalUploaded, totalPending] },
        ],
      });

      if (specialMeetings.length > 0) {
        charts.push({
          title: 'Special Board Meetings Compliance',
          type: 'bar',
          labels: specialMeetings.map(m => `${m.key} Special`),
          datasets: [
            { label: 'Agendas Uploaded', data: specialMeetings.map(m => m.agendas.uploaded), color: '#10b981' },
            { label: 'Minutes Uploaded', data: specialMeetings.map(m => m.minutes.uploaded), color: '#6366f1' },
            { label: 'Pending (Total)', data: specialMeetings.map(m => m.agendas.pending + m.minutes.pending), color: '#f59e0b' },
          ],
        });
      }

      // 3. Compliance Summary Table
      const tableRows: Record<string, string | number>[] = [
        ...regularMeetings.map(m => ({
          'MEETING': `Regular — ${m.key} Qtr`,
          'PERIOD / TYPE': m.monthRange || 'Regular',
          'AGENDAS': `${m.agendas.uploaded} / ${m.agendas.scheduled}`,
          'AGENDA RATE': `${m.agendas.complianceRate}%`,
          'MINUTES': `${m.minutes.uploaded} / ${m.minutes.scheduled}`,
          'MINUTES RATE': `${m.minutes.complianceRate}%`,
        })),
        ...specialMeetings.map(m => ({
          'MEETING': `Special — ${m.key}`,
          'PERIOD / TYPE': 'Special Board Meeting',
          'AGENDAS': `${m.agendas.uploaded} / ${m.agendas.scheduled}`,
          'AGENDA RATE': `${m.agendas.complianceRate}%`,
          'MINUTES': `${m.minutes.uploaded} / ${m.minutes.scheduled}`,
          'MINUTES RATE': `${m.minutes.complianceRate}%`,
        })),
      ];

      const table: TableData = {
        headers: ['MEETING', 'PERIOD / TYPE', 'AGENDAS', 'AGENDA RATE', 'MINUTES', 'MINUTES RATE'],
        rows: tableRows,
      };

      // 4. Leadership Mapping & SUC Directory
      const leadershipRaw = Array.isArray((payloadObj as any).leadership)
        ? (payloadObj as any).leadership
        : [];
      const leadership = leadershipRaw.map((item: any) => ({
        occCode: String(item.occCode || ''),
        chedOfficial: String(item.chedOfficial || 'Unassigned'),
        section: String(item.section || ''),
        activeSucsCount: Number(item.activeSucsCount || (Array.isArray(item.sucs) ? item.sucs.length : 0)),
        sucs: Array.isArray(item.sucs)
          ? item.sucs.map((s: any) => ({
              abbreviation: String(s.abbreviation || ''),
              sucName: String(s.sucName || ''),
              region: String(s.region || ''),
              president: String(s.president || ''),
            }))
          : [],
      }));

      const sucsRaw = Array.isArray((payloadObj as any).sucs)
        ? (payloadObj as any).sucs
        : [];
      const sucs = sucsRaw.map((s: any) => ({
        abbreviation: String(s.abbreviation || ''),
        sucName: String(s.sucName || ''),
        region: String(s.region || ''),
        president: String(s.president || ''),
        occCode: String(s.occCode || ''),
        chedOfficial: String(s.chedOfficial || ''),
        section: String(s.section || ''),
        pastOccCodes: Array.isArray(s.pastOccCodes) ? s.pastOccCodes.map(String) : [],
        compliance: {
          regular: s.compliance?.regular || {},
          special: s.compliance?.special || {},
        },
      }));

      return {
        kpis,
        charts,
        table,
        eAgendaData: {
          year: Number(payloadObj.year || new Date().getFullYear()),
          occCode: String(payloadObj.occCode || 'ALL'),
          suc: (payloadObj as any).suc ? String((payloadObj as any).suc) : undefined,
          generatedAt: payloadObj.generatedAt ? String(payloadObj.generatedAt) : undefined,
          summary: {
            activeSucs,
            totalRegularScheduled: totalScheduled,
            totalRegularUploaded: totalUploaded,
            totalRegularPending: totalPending,
            overallComplianceRate: complianceRate,
          },
          regularMeetings,
          specialMeetings,
          leadership,
          sucs,
        },
      };
    }

    // Case 6: Travel Authority Public Stats Payload
    if (payloadObj && typeof payloadObj === 'object' && 'stats' in payloadObj && 'charts' in payloadObj) {
      const stats = (payloadObj.stats || {}) as any;
      const chartsObj = (payloadObj.charts || {}) as any;

      // 1. KPI Cards
      const total = stats.total || 0;
      const approvedVal = stats.approved || 0;
      const disapprovedVal = stats.disapproved || 0;
      const pendingVal = stats.pending || 0;

      const kpis: KPI[] = [
        { label: 'Total Applications', value: total.toString(), change: 0, trend: 'neutral' },
        { 
          label: 'Approved Requests', 
          value: `${approvedVal} (${total > 0 ? Math.round((approvedVal / total) * 100) : 0}%)`, 
          change: 0, 
          trend: 'neutral' 
        },
        { label: 'Pending Requests', value: pendingVal.toString(), change: 0, trend: 'neutral' },
        { 
          label: 'Disapproved Requests', 
          value: `${disapprovedVal} (${total > 0 ? Math.round((disapprovedVal / total) * 100) : 0}%)`, 
          change: 0, 
          trend: 'neutral' 
        }
      ];

      // 2. Charts
      const charts: ChartData[] = [];

      // SUCData (horizontal bar chart)
      if (chartsObj.SUCData && Array.isArray(chartsObj.SUCData)) {
        charts.push({
          title: 'Travel Applications by SUC',
          type: 'horizontal-bar',
          labels: chartsObj.SUCData.map((d: any) => d._id),
          datasets: [{
            label: 'Permits',
            data: chartsObj.SUCData.map((d: any) => d.count),
            color: '#6366f1'
          }]
        });
      }

      // travelTypeData (donut/pie chart)
      if (chartsObj.travelTypeData && Array.isArray(chartsObj.travelTypeData)) {
        charts.push({
          title: 'Travel Type Distribution',
          type: 'pie',
          labels: chartsObj.travelTypeData.map((d: any) => d._id),
          datasets: [{
            label: 'Travels',
            data: chartsObj.travelTypeData.map((d: any) => d.count)
          }]
        });
      }

      // statusData (pie/donut chart)
      if (chartsObj.statusData && Array.isArray(chartsObj.statusData)) {
        charts.push({
          title: 'Detailed Status Distribution',
          type: 'pie',
          labels: chartsObj.statusData.map((d: any) => d._id),
          datasets: [{
            label: 'Applications',
            data: chartsObj.statusData.map((d: any) => d.count)
          }]
        });
      }

      // 3. SUC permits details table
      let table: TableData = fallback.table;
      if (chartsObj.SUCData && Array.isArray(chartsObj.SUCData)) {
        const rows = chartsObj.SUCData.map((item: any, idx: number) => {
          let rankStr = `#${idx + 1}`;
          if (idx === 0) rankStr = '🏆';
          else if (idx === 1) rankStr = '🥈';
          else if (idx === 2) rankStr = '🥉';

          const countVal = item.count || 0;
          const shareStr = total > 0 ? `${Math.round((countVal / total) * 100)}%` : '0%';

          return {
            'RANK': rankStr,
            'STATE UNIVERSITY / COLLEGE': item._id || 'Unknown SUC',
            'TRAVEL PERMITS ISSUED': countVal,
            'SHARE OF TOTAL': shareStr
          };
        });

        table = {
          headers: ['RANK', 'STATE UNIVERSITY / COLLEGE', 'TRAVEL PERMITS ISSUED', 'SHARE OF TOTAL'],
          rows
        };
      }

      return { kpis, charts, table };
    // Case 6: Travel Authority (TAS) Public Stats Payload
    if (isTasPayload(payloadObj)) {
      return parseTasPayload(payloadObj);
    }

    // Case 5: SPISYS Public Stats Payload (Checked first to avoid matching generic Case 3 object type)
    if (payloadObj && typeof payloadObj === 'object' && 'overview' in payloadObj && 'distributions' in payloadObj && 'rankings' in payloadObj) {
      const overview = (payloadObj.overview || {}) as any;
      const distributions = (payloadObj.distributions || {}) as any;
      const rankings = (payloadObj.rankings || {}) as any;

      // 1. KPI Cards
      const kpis: KPI[] = [
        { label: 'Registered SUCs', value: overview.totalSucs?.toString() || '0', change: 0, trend: 'neutral' },
        { label: 'Total Campuses', value: overview.totalCampuses?.toString() || '0', change: 0, trend: 'neutral' },
        { label: 'Total Programs', value: overview.totalPrograms?.toLocaleString() || '0', change: 0, trend: 'neutral' }
      ];

      // 2. Charts
      const charts: ChartData[] = [];

      // SUCs by Region (column bar chart)
      if (distributions.sucsByRegion && Array.isArray(distributions.sucsByRegion)) {
        charts.push({
          title: 'SUCs by Region',
          type: 'bar',
          labels: distributions.sucsByRegion.map((r: any) => r.region || r.regionCode),
          datasets: [{
            label: 'Institutions',
            data: distributions.sucsByRegion.map((r: any) => r.count),
            color: '#3b82f6'
          }]
        });
      }

      // Top 10 SUCs by Campus Count (horizontal bar chart)
      if (distributions.campusesBySuc && Array.isArray(distributions.campusesBySuc)) {
        charts.push({
          title: 'Top 10 SUCs by Campus Count',
          type: 'horizontal-bar',
          labels: distributions.campusesBySuc.map((s: any) => s.sucName),
          datasets: [{
            label: 'Campuses',
            data: distributions.campusesBySuc.map((s: any) => s.campusCount),
            color: '#6366f1'
          }]
        });
      }

      // Accreditation Levels Donut/Pie Chart
      if (distributions.programsByAccreditationLevel && Array.isArray(distributions.programsByAccreditationLevel)) {
        charts.push({
          title: 'Accreditation Levels',
          type: 'pie',
          labels: distributions.programsByAccreditationLevel.map((lvl: any) => lvl.level),
          datasets: [{
            label: 'Programs',
            data: distributions.programsByAccreditationLevel.map((lvl: any) => lvl.count)
          }]
        });
      }

      // 3. Main Rankings Table: topSucsByProgramQuality
      let table: TableData = fallback.table;
      if (rankings.topSucsByProgramQuality && Array.isArray(rankings.topSucsByProgramQuality)) {
        const rows = rankings.topSucsByProgramQuality.map((item: any, idx: number) => {
          let rankStr = `#${idx + 1}`;
          if (idx === 0) rankStr = '🏆';
          else if (idx === 1) rankStr = '🥈';
          else if (idx === 2) rankStr = '🥉';

          return {
            'RANK': rankStr,
            'SUC': item.sucName || 'Unknown SUC',
            'TOTAL': item.totalPrograms || 0,
            'WITH COPC': item.withCopc || 0,
            'WITHOUT COPC': item.withoutCopc || 0,
            'ACCREDITED': item.accredited || 0
          };
        });

        table = {
          headers: ['RANK', 'SUC', 'TOTAL', 'WITH COPC', 'WITHOUT COPC', 'ACCREDITED'],
          rows
        };
      }

      const parsedData: any = { kpis, charts, table };

      // Custom rankings properties for rendering the side-by-side lists
      if (rankings.topSucsByPrograms && Array.isArray(rankings.topSucsByPrograms)) {
        parsedData.topSucsByPrograms = rankings.topSucsByPrograms.map((item: any, idx: number) => {
          let rankStr = `#${idx + 1}`;
          if (idx === 0) rankStr = '🏆';
          else if (idx === 1) rankStr = '🥈';
          else if (idx === 2) rankStr = '🥉';

          return {
            rank: rankStr,
            name: item.sucName || 'Unknown SUC',
            count: item.programCount || 0
          };
        });
      }


      return parsedData;
    }

    // Case 1: Structured payload that matches UniDash spec
    if (payloadObj.kpis && Array.isArray(payloadObj.kpis) && (payloadObj.charts || payloadObj.table)) {
      return {
        kpis: payloadObj.kpis as KPI[],
        charts: Array.isArray(payloadObj.charts) ? (payloadObj.charts as ChartData[]) : fallback.charts,
        table: payloadObj.table && Array.isArray((payloadObj.table as Record<string, unknown>).rows) 
          ? (payloadObj.table as TableData) 
          : fallback.table,
      };
    }

    // Case 2: Payload is an array of objects (e.g. list from /users, /todos, etc)
    if (Array.isArray(payload)) {
      const rows = (payload as Record<string, unknown>[]).slice(0, 40).map((item) => {
        const row: Record<string, string | number> = {};
        Object.entries(item).forEach(([key, val]) => {
          if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
            row[key] = val.toString();
          } else if (val && typeof val === 'object') {
            const valObj = val as Record<string, unknown>;
            row[key] = (valObj.name?.toString()) || (valObj.id?.toString()) || JSON.stringify(val).slice(0, 30);
          }
        });
        return row;
      });

      const headers = rows.length > 0 ? Object.keys(rows[0]).slice(0, 6) : fallback.table.headers;

      // Make smart KPIs
      const kpis: KPI[] = [
        { label: 'Total Records', value: payload.length, change: 0, trend: 'neutral' },
      ];

      // If there are numeric fields, calculate averages
      const numberFields = headers.filter(h => rows.some(r => !isNaN(Number(r[h]))));
      if (numberFields.length > 0) {
        const target = numberFields[0];
        const sum = rows.reduce((acc, curr) => acc + (Number(curr[target]) || 0), 0);
        const avg = rows.length > 0 ? Math.round(sum / rows.length).toString() : '0';
        kpis.push({ label: `Avg. ${target}`, value: avg, change: 0, trend: 'neutral' });
      }

      kpis.push({ label: 'Connection Status', value: 'Online', change: 0, trend: 'neutral' });
      kpis.push({ label: 'Data Schema', value: 'Array JSON', change: 0, trend: 'neutral' });

      // Generate a dynamic distribution chart
      const stringFields = headers.filter(h => h.toLowerCase() !== 'id' && !numberFields.includes(h));
      const charts: ChartData[] = [];

      if (stringFields.length > 0) {
        const categoryField = stringFields[0];
        const counts: Record<string, number> = {};
        rows.forEach(r => {
          const val = (r[categoryField] || 'Unknown').toString().slice(0, 15);
          counts[val] = (counts[val] || 0) + 1;
        });

        const labels = Object.keys(counts).slice(0, 5);
        const dataVals = Object.values(counts).slice(0, 5);

        charts.push({
          title: `Distribution by ${categoryField}`,
          type: 'bar',
          labels,
          datasets: [{ label: 'Count', data: dataVals, color: '#6366f1' }]
        });
      }

      return {
        kpis: kpis.slice(0, 4),
        charts: charts.length > 0 ? charts : fallback.charts,
        table: { headers, rows }
      };
    }

    // Case 4: BPMSP Analytics Payload (specifically checking if payload is an object containing 'applications' property)
    if (payloadObj && typeof payloadObj === 'object' && 'applications' in payloadObj && !Array.isArray(payloadObj)) {
      const apps = (payloadObj.applications || {}) as any;
      const evals = (payloadObj.evaluations || {}) as any;
      const awards = (payloadObj.awards || {}) as any;
      const calendar = (payloadObj.calendar || {}) as any;

      // Calculate Initially Accepted per day (average evaluated counts per day)
      let initiallyAcceptedPerDayVal = 0;
      if (evals.trends?.day && Array.isArray(evals.trends.day) && evals.trends.day.length > 0) {
        const totalCount = evals.trends.day.reduce((sum: number, t: { count?: number }) => sum + (t.count || 0), 0);
        initiallyAcceptedPerDayVal = totalCount / evals.trends.day.length;
      } else if (apps.statuses?.evaluated) {
        initiallyAcceptedPerDayVal = apps.statuses.evaluated / 30;
      }
      const initiallyAcceptedPerDayStr = initiallyAcceptedPerDayVal ? Math.round(initiallyAcceptedPerDayVal).toLocaleString() : '0';

      // 1. KPI Cards
      const kpis: KPI[] = [
        { 
          label: 'Total Applications', 
          value: apps.total?.toLocaleString() || '0',
          change: 0,
          trend: 'neutral'
        },
        { 
          label: 'Initially Accepted Applications', 
          value: `${apps.statuses?.evaluated?.toLocaleString() || '0'} (${apps.total ? Math.round((apps.statuses?.evaluated / apps.total) * 100) : 0}%)`,
          change: 0,
          trend: 'neutral'
        },
        { 
          label: 'Pending Applications', 
          value: apps.statuses?.pending?.toLocaleString() || '0',
          change: 0,
          trend: 'neutral'
        },
        { 
          label: 'Initially Accepted Per Day', 
          value: initiallyAcceptedPerDayStr,
          change: 0,
          trend: 'neutral'
        }
      ];

      // 2. Charts
      const charts: ChartData[] = [];

      // Chart 1: Application Statuses Donut Chart
      if (apps.statuses) {
        const statuses = apps.statuses;
        const labels = Object.keys(statuses).map(s => {
          if (s === 'evaluated') return 'Initially Accepted';
          return s.charAt(0).toUpperCase() + s.slice(1);
        });
        const data = Object.values(statuses) as number[];
        charts.push({
          title: 'Application Status Distribution',
          type: 'pie',
          labels,
          datasets: [{ label: 'Applications', data }]
        });
      }

      // Chart 2: Special Groups Bar Chart (Top 5 excluding None)
      if (apps.specialGroups && Array.isArray(apps.specialGroups)) {
        const sortedGroups = [...apps.specialGroups]
          .filter((g: any) => g.label !== 'None' && g.label !== 'null')
          .sort((a: any, b: any) => b.count - a.count)
          .slice(0, 5);
        
        if (sortedGroups.length > 0) {
          charts.push({
            title: 'Top Special Groups (Excluding General)',
            type: 'bar',
            labels: sortedGroups.map((g: any) => g.label),
            datasets: [{ 
              label: 'Applicants', 
              data: sortedGroups.map((g: any) => g.count),
              color: '#3b82f6'
            }]
          });
        }
      }

      // Chart 3: Region Distribution Grouped Bar Chart (Top 8 regions)
      if (apps.regionDistribution && Array.isArray(apps.regionDistribution)) {
        const topRegions = [...apps.regionDistribution]
          .sort((a: any, b: any) => b.count - a.count)
          .slice(0, 8);

        const regionNameMap: Record<string, string> = {
          "01": "R1", "02": "R2", "03": "R3", "04": "R4A", "05": "R5", "06": "R6",
          "07": "R7", "08": "R8", "09": "R9", "10": "R10", "11": "R11", "12": "R12",
          "13": "R13", "14": "BARMM", "16": "CAR", "17": "R4B", "18": "NIR", "19": "NCR"
        };

        charts.push({
          title: 'Regional Application Volume & Initial Acceptance',
          type: 'bar',
          labels: topRegions.map((r: any) => regionNameMap[r.regionCode] || r.regionCode),
          datasets: [
            { label: 'Total Applications', data: topRegions.map((r: any) => r.count), color: '#6366f1' },
            { label: 'Initially Accepted', data: topRegions.map((r: any) => r.evaluatedCount), color: '#10b981' }
          ]
        });
      }

      // Chart 4: Top Programs Bar Chart (Top 5)
      if (apps.topPrograms && Array.isArray(apps.topPrograms)) {
        const topProgs = apps.topPrograms.slice(0, 5);
        charts.push({
          title: 'Top 5 Programs by Application Count',
          type: 'bar',
          labels: topProgs.map((p: any) => p.name.length > 20 ? p.name.slice(0, 20) + '...' : p.name),
          datasets: [{ 
            label: 'Applications', 
            data: topProgs.map((p: any) => p.count),
            color: '#ec4899'
          }]
        });
      }

      // Chart 5: Top Schools Bar Chart (Top 5)
      if (apps.topSchools && Array.isArray(apps.topSchools)) {
        const topSchs = apps.topSchools.slice(0, 5);
        charts.push({
          title: 'Top 5 Higher Education Institutions',
          type: 'bar',
          labels: topSchs.map((s: any) => s.name.length > 20 ? s.name.slice(0, 20) + '...' : s.name),
          datasets: [{ 
            label: 'Applications', 
            data: topSchs.map((s: any) => s.count),
            color: '#8b5cf6'
          }]
        });
      }

      const fullRegionMap: Record<string, { short: string; name: string }> = {
        "01": { short: "01", name: "Region I (Ilocos Region)" },
        "02": { short: "02", name: "Region II (Cagayan Valley)" },
        "03": { short: "03", name: "Region III (Central Luzon)" },
        "04": { short: "04", name: "Region IV-A (CALABARZON)" },
        "05": { short: "05", name: "Region V (Bicol Region)" },
        "06": { short: "06", name: "Region VI (Western Visayas)" },
        "07": { short: "07", name: "Region VII (Central Visayas)" },
        "08": { short: "08", name: "Region VIII (Eastern Visayas)" },
        "09": { short: "09", name: "Region IX (Zamboanga Peninsula)" },
        "10": { short: "10", name: "Region X (Northern Mindanao)" },
        "11": { short: "11", name: "Region XI (Davao Region)" },
        "12": { short: "12", name: "Region XII (SOCCSKSARGEN)" },
        "13": { short: "13", name: "National Capital Region (NCR)" },
        "14": { short: "14", name: "Cordillera Administrative Region (CAR)" },
        "16": { short: "16", name: "Caraga (Region XIII)" },
        "17": { short: "17", name: "MIMAROPA Region" },
        "18": { short: "18", name: "Negros Island Region (NIR)" },
        "19": { short: "19", name: "Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)" },
        "19_barmm": { short: "BARMM", name: "Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)" },
      };

      // Format regionDistribution with full descriptive names
      const formattedRegionDistribution = apps.regionDistribution && Array.isArray(apps.regionDistribution)
        ? apps.regionDistribution.map((r: any) => {
            const code = String(r.regionCode || r.regionName || r._id || '');
            const meta = fullRegionMap[code] || { short: code, name: r.regionName && r.regionName.length > 3 ? r.regionName : `Region ${code}` };
            return {
              ...r,
              regionCode: code,
              regionName: meta.name,
              regionCodeShort: meta.short
            };
          })
        : [];

      // 3. Table Data: Region Distribution detail table
      let table: TableData = fallback.table;
      if (formattedRegionDistribution.length > 0) {
        const rows = formattedRegionDistribution.map((r: any) => {
          const total = r.count || 0;
          const evaluated = r.evaluatedCount || 0;
          const rate = total > 0 ? `${Math.round((evaluated / total) * 100)}%` : '0%';
          return {
            'Region Code': r.regionCode,
            'Region Name': r.regionName,
            'Total Applications': total,
            'Initially Accepted Applications': evaluated,
            'Initial Acceptance Rate': rate
          };
        });

        table = {
          headers: ['Region Code', 'Region Name', 'Total Applications', 'Initially Accepted Applications', 'Initial Acceptance Rate'],
          rows
        };
      }

      const parsedData: any = { kpis: kpis.slice(0, 4), charts, table };

      // Helper to map regionDistribution into regionProcessing if not explicitly supplied
      const liveRegionProcessing = (payloadObj as any).regionProcessing || (
        formattedRegionDistribution.length > 0 ? {
          nationalSummary: {
            avgDailyProcessing: Number((formattedRegionDistribution.reduce((acc: number, r: any) => acc + (r.evaluatedCount || 0), 0) / (formattedRegionDistribution.length * 30)).toFixed(1)),
            avgMonthlyProcessing: Number((formattedRegionDistribution.reduce((acc: number, r: any) => acc + (r.evaluatedCount || 0), 0) / formattedRegionDistribution.length).toFixed(1)),
            totalYearlyProcessing: formattedRegionDistribution.reduce((acc: number, r: any) => acc + (r.evaluatedCount || 0), 0),
          },
          regions: formattedRegionDistribution.map((r: any) => {
            const code = String(r.regionCode || '');
            const total = r.count || 0;
            const processed = r.evaluatedCount || 0;
            const avgDay = Number((processed / 30).toFixed(1));
            return {
              regionCode: code,
              regionCodeShort: r.regionCodeShort || code,
              regionName: r.regionName,
              totalApplications: total,
              processedApplications: processed,
              daily: { avgPerDay: avgDay, todayProcessed: 0, maxPerDay: Math.round(avgDay * 2.5) },
              monthly: { avgPerMonth: processed, currentMonthProcessed: 0 },
              yearly: { avgPerYear: processed },
            };
          })
        } : null
      );

      // Helper to map regionDistribution into regionSlots if not explicitly supplied
      const liveRegionSlots = (payloadObj as any).regionSlots || (
        formattedRegionDistribution.length > 0 ? {
          calendar: {
            academicYear: calendar.academicYear || '2026-2027',
            semester: '1st Semester',
            status: 'active'
          },
          regions: formattedRegionDistribution.map((r: any) => {
            const code = String(r.regionCode || '');
            const total = r.count || 0;
            const evaluated = r.evaluatedCount || 0;
            return {
              regionCode: code,
              regionName: r.regionName,
              applicants: total,
              submittedToRegion: evaluated,
              sendLimit: Math.round(total * 0.9),
              totalSlots: Math.round(total * 1.1),
            };
          })
        } : null
      );

      // Attach full BPMS raw data strictly from live endpoint payload
      parsedData.bpmsData = {
        statCards: {
          totalApplications: apps.total || 0,
          initiallyAccepted: evals.total || apps.statuses?.evaluated || 0,
          avgScore: evals.averageTotalScore || 0,
          awardsCount: awards.total || 0,
          financialBenefit: awards.totalFinancialBenefit || 0,
          specialEquityCount: apps.disabilityCount || 0,
        },
        applicationStatuses: apps.statuses 
          ? Object.entries(apps.statuses).map(([status, count]) => ({ status, count: count as number }))
          : [],
        evaluationStatuses: evals.statuses 
          ? Object.entries(evals.statuses).map(([status, count]) => ({ status, count: count as number }))
          : [],
        awardStatuses: awards.statuses 
          ? Object.entries(awards.statuses).map(([status, count]) => ({ status, count: count as number }))
          : [],
        topPrograms: apps.topPrograms || [],
        topSchools: apps.topSchools || [],
        regionDistribution: formattedRegionDistribution,
        specialGroups: apps.specialGroups || [],
        regionProcessing: liveRegionProcessing,
        regionSlots: liveRegionSlots,
        trendData: apps.trends || null,
      };

      // Full Schools Table list (for additional lists tab display)
      if (apps.topSchools && Array.isArray(apps.topSchools)) {
        parsedData.schoolsTable = {
          headers: ['School Name', 'Total Applications'],
          rows: apps.topSchools.map((s: any) => ({
            'School Name': s.name || 'Unknown School',
            'Total Applications': s.count || 0
          }))
        };
      }

      // Full Programs Table list (for additional lists tab display)
      if (apps.topPrograms && Array.isArray(apps.topPrograms)) {
        parsedData.programsTable = {
          headers: ['Program Name', 'Total Applications'],
          rows: apps.topPrograms.map((p: any) => ({
            'Program Name': p.name || 'Unknown Program',
            'Total Applications': p.count || 0
          }))
        };
      }

      // Dynamic Trends mapping with alignment
      if (apps.trends && evals.trends) {
        const dailyAligned = alignTrends(apps.trends.day, evals.trends.day, 'day');
        const monthlyAligned = alignTrends(apps.trends.month, evals.trends.month, 'month');
        const yearlyAligned = alignTrends(apps.trends.year, evals.trends.year, 'year');

        parsedData.trends = {
          day: {
            title: 'Daily Application & Initial Acceptance Trends',
            type: 'line',
            labels: dailyAligned.labels,
            datasets: dailyAligned.datasets
          },
          month: {
            title: 'Monthly Application & Initial Acceptance Trends',
            type: 'line',
            labels: monthlyAligned.labels.map(m => {
              // Format YYYY-MM into readable month (e.g. 2026-05 -> May)
              const match = m.match(/^(\d{4})-(\d{2})$/);
              if (match) {
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const idx = parseInt(match[2], 10) - 1;
                return months[idx] || m;
              }
              return m;
            }),
            datasets: monthlyAligned.datasets
          },
          year: {
            title: 'Yearly Application & Initial Acceptance Trends',
            type: 'line',
            labels: yearlyAligned.labels,
            datasets: yearlyAligned.datasets
          }
        };
      } else {
        // Mock fallback trends - generate exactly 30 days for daily demo view
        const mockDayLabels: string[] = [];
        const mockDayApps: number[] = [];
        const mockDayEvals: number[] = [];
        const baseDate = new Date();
        baseDate.setDate(baseDate.getDate() - 5);
        for (let i = 29; i >= 0; i--) {
          const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - i);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          mockDayLabels.push(`${yyyy}-${mm}-${dd}`);
          
          const dayFactor = 30 - i;
          const appsVal = Math.round(150 + dayFactor * 8 + Math.sin(dayFactor / 2) * 30);
          const evalsVal = Math.round(appsVal * 0.45 + Math.cos(dayFactor / 2) * 15);
          mockDayApps.push(appsVal);
          mockDayEvals.push(evalsVal);
        }

        parsedData.trends = {
          day: {
            title: 'Daily Application & Initial Acceptance Trends (Demo)',
            type: 'line',
            labels: mockDayLabels,
            datasets: [
              { label: 'Applications', data: mockDayApps, color: '#6366f1' },
              { label: 'Initially Accepted', data: mockDayEvals, color: '#10b981' }
            ]
          },
          month: {
            title: 'Monthly Application & Initial Acceptance Trends (Demo)',
            type: 'line',
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [
              { label: 'Applications', data: [1200, 1500, 1800, 2200, 2900, 3400], color: '#6366f1' },
              { label: 'Initially Accepted', data: [800, 1000, 1200, 1500, 2000, 2400], color: '#10b981' }
            ]
          },
          year: {
            title: 'Yearly Application & Initial Acceptance Trends (Demo)',
            type: 'line',
            labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
            datasets: [
              { label: 'Applications', data: [8000, 12000, 15000, 19000, 24000, 31000], color: '#6366f1' },
              { label: 'Initially Accepted', data: [6000, 9000, 11000, 14000, 18000, 23000], color: '#10b981' }
            ]
          }
        };
      }

      return parsedData;
    }

    // Case 3: Payload is a generic key-value object
    if (typeof payload === 'object') {
      const kpis: KPI[] = [];
      const tableRows: Record<string, string | number>[] = [];

      Object.entries(payloadObj).forEach(([key, val]) => {
        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim();
        if (typeof val === 'number') {
          kpis.push({
            label: formattedKey,
            value: formatCompact(val),
            change: 0,
            trend: 'neutral'
          });
        } else if (typeof val === 'string' || typeof val === 'boolean') {
          tableRows.push({ 'Attribute': formattedKey, 'Value': val.toString() });
        }
      });

      if (kpis.length === 0) {
        kpis.push({ label: 'Data Status', value: 'Ready', change: 0, trend: 'neutral' });
      }
      kpis.push({ label: 'Schema Type', value: 'Object Map', change: 0, trend: 'neutral' });

      return {
        kpis: kpis.slice(0, 4),
        charts: fallback.charts,
        table: {
          headers: ['Attribute', 'Value'],
          rows: tableRows.length > 0 ? tableRows : [{ 'Attribute': 'System Status', 'Value': 'Online' }]
        }
      };
    }

    return fallback;
  }, []);

  // Helper to build URL with query params from filter state
  const buildUrlWithFilters = useCallback((baseUrl: string, filterObj: typeof filters) => {
    if (!baseUrl) return baseUrl;
    try {
      const url = new URL(baseUrl);
      Object.entries(filterObj).forEach(([key, val]) => {
        if (val) {
          url.searchParams.set(key, val);
        }
      });
      return url.toString();
    } catch (e) {
      const separator = baseUrl.includes('?') ? '&' : '?';
      const params = Object.entries(filterObj)
        .filter(([_, val]) => val)
        .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
        .join('&');
      return params ? `${baseUrl}${separator}${params}` : baseUrl;
    }
  }, []);

  // Parsed results per system+URL, so revisiting a system renders instantly while it revalidates
  const cacheRef = useRef(new Map<string, { data: DashboardMockData; updated: Date }>());
  // Only the latest request may update the view (a slow response for a system the user
  // already left must not overwrite the current one)
  const requestIdRef = useRef(0);

  const fetchParsed = useCallback(async (system: System, currentFilters: typeof filters, force = false) => {
    if (!system.apiUrl) throw new Error(`${system.name} has no API URL`);
    const finalUrl = buildUrlWithFilters(system.apiUrl, currentFilters);
    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: finalUrl,
        method: system.method || 'GET',
        headers: system.headers || {},
        force,
      })
    });

    const resJson = await response.json();
    if (!(response.ok && resJson.status >= 200 && resJson.status < 300)) {
      throw new Error(resJson.error || `Failed with status ${resJson.status}`);
    }

    const parsed = parsePayload(resJson.data, system.mockData);
    if (system.id === 'bpmsp' && resJson.data && resJson.data.filters) {
      (parsed as any).resolvedFilters = resJson.data.filters;
    }
    const entry = { data: parsed, updated: new Date(resJson.cachedAt ?? Date.now()) };
    cacheRef.current.set(`${system.id} ${finalUrl}`, entry);
    return entry;
  }, [parsePayload, buildUrlWithFilters]);

  // Fetch handler
  const loadDashboardData = useCallback(async (system: System, currentFilters: typeof filters, force = false) => {
    const requestId = ++requestIdRef.current;

    if (!system.apiUrl) {
      // Empty API URL -> display mock fallback instantly
      setResolvedData(system.mockData);
      setDataSystemId(system.id);
      setError(null);
      setLastUpdated(new Date());
      setIsLoading(false);
      return;
    }

    // Show cached data immediately, then revalidate
    const cached = cacheRef.current.get(`${system.id} ${buildUrlWithFilters(system.apiUrl, currentFilters)}`);
    if (cached && !force) {
      setResolvedData(cached.data);
      setDataSystemId(system.id);
      setLastUpdated(cached.updated);
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, updated } = await fetchParsed(system, currentFilters, force);
      if (requestId !== requestIdRef.current) return;
      setResolvedData(data);
      setDataSystemId(system.id);
      setLastUpdated(updated);
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) return;
      console.error(err);
      const errMsg = err instanceof Error ? err.message : 'Connection error.';
      setError(errMsg);
      // Keep any cached data; otherwise display fallback mock data with the failure notice
      if (!cached) {
        setResolvedData(system.mockData);
        setDataSystemId(system.id);
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [fetchParsed, buildUrlWithFilters]);

  // Warm every system's data in the background so switching systems doesn't wait on slow APIs
  useEffect(() => {
    const emptyFilters = {
      regionCode: '', academicYear: '', calendarId: '', status: '', sex: '',
      startDate: '', endDate: '', schoolId: '', programId: '',
    };
    offices.flatMap(o => o.systems)
      .filter(s => s.apiUrl)
      .forEach(s => { fetchParsed(s, emptyFilters).catch(() => {}); });
  }, [offices, fetchParsed]);

  // Reset filters and trigger load when system selection changes
  useEffect(() => {
    const initialFilters = {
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
    setFilters(initialFilters);

    if (activeSystem) {
      const timer = setTimeout(() => {
        loadDashboardData(activeSystem, initialFilters);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeOfficeId, activeSystemId, activeSystem, loadDashboardData]);

  // Handle system selection
  const handleSelectSystem = (officeId: string, systemId: string) => {
    setActiveOfficeId(officeId);
    setActiveSystemId(systemId);
  };

  const handleApplyFilters = useCallback((newFilters: typeof filters) => {
    setFilters(newFilters);
    if (activeSystem) {
      loadDashboardData(activeSystem, newFilters);
    }
  }, [activeSystem, loadDashboardData]);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Top Navbar Navigation */}
      <Navbar
        offices={offices}
        activeOfficeId={activeOfficeId}
        activeSystemId={activeSystemId}
        onSelectSystem={handleSelectSystem}
      />

      {/* Main Panel Content */}
      <main className="flex-1 p-6 md:p-8 lg:p-10 overflow-y-auto min-w-0 max-h-screen">
        {activeSystem ? (
          resolvedData && dataSystemId === activeSystem.id ? (
            <DashboardView
              system={activeSystem}
              officeName={activeOffice?.name || ''}
              data={resolvedData}
              isLoading={isLoading}
              error={error}
              onRefresh={() => loadDashboardData(activeSystem, filters, true)}
              lastUpdated={lastUpdated}
              filters={filters}
              onApplyFilters={handleApplyFilters}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 glass-panel rounded-3xl min-h-[400px]">
              <RefreshCw className="h-12 w-12 text-indigo-500 mb-4 animate-spin" />
              <h3 className="text-base font-bold text-zinc-950 uppercase tracking-wider">Loading Dashboard Data</h3>
              <p className="text-xs text-zinc-500 mt-2 max-w-sm">
                Fetching metrics and analytics for {activeSystem.name}. Please wait...
              </p>
            </div>
          )
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-12 glass-panel rounded-3xl min-h-[300px]">
            <Network className="h-12 w-12 text-zinc-400 mb-4 animate-pulse" />
            <h3 className="text-base font-bold text-zinc-950 uppercase tracking-wider">No Active Dashboard</h3>
            <p className="text-xs text-zinc-500 mt-2 max-w-sm">
              Please choose an office and select a system from the navigation bar to inspect metric data.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
