'use client';

import React from 'react';
import { Building2, Search, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { TasSucDetail } from '../../types';

const OFFICIAL = '#257de0';
const PERSONAL = '#f47230';
const PAGE_SIZE = 10;

const count = (s: TasSucDetail, re: RegExp) => s.requests.filter(r => re.test(r.status)).length;

/**
 * Every SUC ranked by requests, each row carrying its official/personal split as a bar and its
 * outcomes as figures. Replaces a top-N bar chart plus a separate table of the same numbers.
 */
export default function SucLeaderboard({
  sucs,
  total,
  onExportCsv,
}: {
  sucs: TasSucDetail[];
  /** All requests in view, for each SUC's share. */
  total: number;
  onExportCsv?: () => void;
}) {
  const [query, setQuery] = React.useState('');
  const [page, setPage] = React.useState(1);

  const ranked = React.useMemo(
    () => [...sucs].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).map((s, i) => ({ ...s, rank: i + 1 })),
    [sucs],
  );
  const q = query.trim().toLowerCase();
  const rows = q ? ranked.filter(s => s.name.toLowerCase().includes(q)) : ranked;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const max = Math.max(1, ...ranked.map(s => s.count));
  const hasOutcomes = sucs.some(s => s.requests.length > 0);

  if (!sucs.length) return null;

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5">
      <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-zinc-500" />
            SUC leaderboard
          </h3>
          <p className="text-xs text-zinc-500 mt-1">All {sucs.length.toLocaleString()} SUCs ranked by travel requests</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] text-zinc-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: OFFICIAL }} />Official</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: PERSONAL }} />Personal</span>
          </div>
          <label className="relative">
            <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={e => { setQuery(e.target.value); setPage(1); }}
              placeholder="Find a SUC"
              aria-label="Find a SUC"
              className="text-xs rounded-lg border border-zinc-200 pl-8 pr-2.5 py-1.5 w-48 outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </label>
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="text-xs font-semibold rounded-lg border border-zinc-200 px-2.5 py-1.5 flex items-center gap-1.5 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
        </div>
      </header>

      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500 border-b border-zinc-200">
              <th className="px-2 py-2.5 font-semibold w-10 text-right">#</th>
              <th className="px-3 py-2.5 font-semibold">SUC</th>
              <th className="px-3 py-2.5 font-semibold w-[38%]">Requests</th>
              {hasOutcomes && (
                <>
                  <th className="px-3 py-2.5 font-semibold text-right">Approved</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Disapproved</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Cancelled</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {shown.map(s => {
              const approved = count(s, /^approved/i);
              const disapproved = count(s, /disapproved|denied|rejected/i);
              const cancelled = count(s, /cancel|withdraw/i);
              const share = total > 0 ? Math.round((s.count / total) * 100) : 0;
              return (
                <tr key={s.name} className="hover:bg-zinc-50/70">
                  <td className="px-2 py-2.5 text-right tabular-nums text-zinc-400">{s.rank}</td>
                  <td className="px-3 py-2.5 text-zinc-900 font-medium max-w-[18rem] truncate" title={s.name}>{s.name}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex-1 flex h-2.5 gap-[2px]"
                        role="img"
                        aria-label={`${s.count} requests: ${s.official} official, ${s.personal} personal`}
                        title={`${s.official} official · ${s.personal} personal`}
                      >
                        {/* The bar's length is the SUC's total against the leader; its segments split it. */}
                        <div className="flex h-full gap-[2px] rounded-r overflow-hidden" style={{ width: `${(s.count / max) * 100}%` }}>
                          {s.official > 0 && <div className="h-full" style={{ flex: s.official, backgroundColor: OFFICIAL }} />}
                          {s.personal > 0 && <div className="h-full" style={{ flex: s.personal, backgroundColor: PERSONAL }} />}
                        </div>
                      </div>
                      <span className="w-16 shrink-0 text-right tabular-nums">
                        <span className="font-semibold text-zinc-900">{s.count}</span>
                        <span className="text-zinc-400 ml-1.5">{share}%</span>
                      </span>
                    </div>
                  </td>
                  {hasOutcomes && (
                    <>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${approved ? 'text-zinc-900' : 'text-zinc-300'}`}>{approved}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${disapproved ? 'text-zinc-900 font-semibold' : 'text-zinc-300'}`}>{disapproved}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${cancelled ? 'text-zinc-900' : 'text-zinc-300'}`}>{cancelled}</td>
                    </>
                  )}
                </tr>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={hasOutcomes ? 6 : 3} className="px-3 py-8 text-center text-zinc-400 italic">No SUC matches “{query}”.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between mt-4 text-xs text-zinc-500">
          <span className="tabular-nums">
            {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, rows.length)} of {rows.length}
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
