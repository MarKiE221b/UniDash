'use client';

import React from 'react';
import { ListChecks, Search, Download, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { TasRequest } from '../../types';

const PAGE_SIZE = 10;
const DAY_MS = 86_400_000;

const toDate = (s: string) => {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
};
const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—';
/** Trip length as travelTo − travelFrom, the same measure as the API's avgDurationDays. */
const tripDays = (r: TasRequest) => {
  const from = toDate(r.travelFrom);
  const to = toDate(r.travelTo);
  return from && to ? Math.max(0, Math.round((to.getTime() - from.getTime()) / DAY_MS)) : null;
};

const statusColor = (status: string) => {
  const s = status.toLowerCase();
  if (/disapproved|denied|rejected/.test(s)) return '#ec4647';
  if (/approved/.test(s)) return '#008a17';
  if (/cancel|withdraw/.test(s)) return '#71717a';
  if (/endorse/.test(s)) return '#257de0';
  if (/review/.test(s)) return '#6a4ce2';
  if (/return/.test(s)) return '#f47230';
  return '#b07800';
};

type SortKey = 'travelFrom' | 'sucName' | 'destination' | 'days' | 'status' | 'referenceId';

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-xs font-semibold rounded-full border px-3 py-1 transition-colors cursor-pointer flex items-center gap-1.5 ${
        active ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
      }`}
    >
      {children}
    </button>
  );
}

export default function RequestsTable({ requests, title = 'All travel requests' }: { requests: TasRequest[]; title?: string }) {
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('');
  const [type, setType] = React.useState('');
  const [sort, setSort] = React.useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'travelFrom', dir: 'desc' });
  const [page, setPage] = React.useState(1);

  const countBy = (key: 'status' | 'travelType') => {
    const m = new Map<string, number>();
    requests.forEach(r => m.set(r[key], (m.get(r[key]) ?? 0) + 1));
    return [...m.entries()].filter(([k]) => k).sort((a, b) => b[1] - a[1]);
  };
  const statuses = countBy('status');
  const types = countBy('travelType');

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = requests.filter(
      r =>
        (!status || r.status === status) &&
        (!type || r.travelType === type) &&
        (!q || [r.referenceId, r.sucName, r.destination].some(v => v.toLowerCase().includes(q))),
    );
    const value = (r: TasRequest): string | number => {
      if (sort.key === 'travelFrom') return toDate(r.travelFrom)?.getTime() ?? 0;
      if (sort.key === 'days') return tripDays(r) ?? -1;
      return r[sort.key].toLowerCase();
    };
    return filtered.sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      const c = va < vb ? -1 : va > vb ? 1 : 0;
      return sort.dir === 'asc' ? c : -c;
    });
  }, [requests, query, status, type, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    setSort(s => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'travelFrom' || key === 'days' ? 'desc' : 'asc' }));
    setPage(1);
  };

  const exportCsv = () => {
    const headers = ['Reference ID', 'SUC', 'Destination', 'Travel Type', 'Travel From', 'Travel To', 'Trip Days', 'Status'];
    const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const iso = (s: string) => toDate(s)?.toISOString().slice(0, 10) ?? '';
    const csv = [
      headers.map(cell).join(','),
      ...rows.map(r =>
        [r.referenceId, r.sucName, r.destination, r.travelType, iso(r.travelFrom), iso(r.travelTo), tripDays(r), r.status].map(cell).join(','),
      ),
    ].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tas-travel-requests.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const th = (k: SortKey, label: string, className = '') => {
    const active = sort.key === k;
    const icon = !active
      ? <ArrowUpDown className="h-3 w-3 text-zinc-300" />
      : sort.dir === 'asc'
        ? <ArrowUp className="h-3 w-3 text-indigo-600" />
        : <ArrowDown className="h-3 w-3 text-indigo-600" />;
    return (
      <th className={`px-3 py-2.5 font-semibold ${className}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 cursor-pointer hover:text-zinc-900">
          {label}
          {icon}
        </button>
      </th>
    );
  };

  if (!requests.length) return null;

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-zinc-500" />
            {title}
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            {rows.length === requests.length
              ? `${requests.length.toLocaleString()} requests`
              : `${rows.length.toLocaleString()} of ${requests.length.toLocaleString()} requests`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative">
            <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={e => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search reference, SUC, destination"
              aria-label="Search requests"
              className="text-xs rounded-lg border border-zinc-200 pl-8 pr-2.5 py-1.5 w-64 outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!rows.length}
            className="text-xs font-semibold rounded-lg border border-zinc-200 px-2.5 py-1.5 flex items-center gap-1.5 text-zinc-700 hover:bg-zinc-50 cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          <Chip active={!status} onClick={() => { setStatus(''); setPage(1); }}>All statuses</Chip>
          {statuses.map(([s, n]) => (
            <Chip key={s} active={status === s} onClick={() => { setStatus(status === s ? '' : s); setPage(1); }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColor(s) }} />
              {s}
              <span className={`font-normal tabular-nums ${status === s ? 'text-indigo-100' : 'text-zinc-400'}`}>{n}</span>
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by travel type">
          {types.map(([t, n]) => (
            <Chip key={t} active={type === t} onClick={() => { setType(type === t ? '' : t); setPage(1); }}>
              {t}
              <span className={`font-normal tabular-nums ${type === t ? 'text-indigo-100' : 'text-zinc-400'}`}>{n}</span>
            </Chip>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500 border-b border-zinc-200">
              {th('referenceId', 'Reference')}
              {th('sucName', 'SUC')}
              {th('destination', 'Destination')}
              {th('travelFrom', 'Travel dates')}
              {th('days', 'Days', 'text-right')}
              {th('status', 'Status')}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {shown.map(r => {
              const official = /official/i.test(r.travelType);
              const color = statusColor(r.status);
              return (
                <tr key={r.referenceId || `${r.sucName}-${r.travelFrom}`} className="hover:bg-zinc-50/70">
                  <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-600 whitespace-nowrap">{r.referenceId || '—'}</td>
                  <td className="px-3 py-2.5 text-zinc-900 font-medium max-w-[16rem] truncate" title={r.sucName}>{r.sucName}</td>
                  <td className="px-3 py-2.5 text-zinc-700 max-w-[16rem]">
                    <span className="block truncate capitalize" title={r.destination}>{r.destination.toLowerCase()}</span>
                    <span className="text-[10px] font-medium text-zinc-500 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: official ? '#257de0' : '#f47230' }} />
                      {official ? 'Official' : 'Personal'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-zinc-700 whitespace-nowrap tabular-nums">
                    {fmtDate(toDate(r.travelFrom))} – {fmtDate(toDate(r.travelTo))}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-900 font-semibold">{tripDays(r) ?? '—'}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                      style={{ color, borderColor: `${color}40`, backgroundColor: `${color}0d` }}
                    >
                      {r.status || 'Unknown'}
                    </span>
                  </td>
                </tr>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-zinc-400 italic">No requests match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between mt-4 text-xs text-zinc-500">
          <span className="tabular-nums">
            {((current - 1) * PAGE_SIZE + 1).toLocaleString()}–{Math.min(current * PAGE_SIZE, rows.length).toLocaleString()} of{' '}
            {rows.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current <= 1}
              aria-label="Previous page"
              className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 cursor-pointer disabled:opacity-40 disabled:cursor-default"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 tabular-nums">Page {current} of {pages}</span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pages}
              aria-label="Next page"
              className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 cursor-pointer disabled:opacity-40 disabled:cursor-default"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
