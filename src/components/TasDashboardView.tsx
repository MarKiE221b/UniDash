'use client';

import React from 'react';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Ban,
  Clock,
  Send,
  Search,
  Undo2,
  Hourglass,
  PlaneTakeoff,
  AlarmClock,
  Timer,
  MapPin,
  Landmark,
  AlertTriangle,
  CalendarDays,
  Target,
  UserCheck,
  CloudOff,
  RefreshCw,
  GitBranch,
  Luggage,
} from 'lucide-react';
import { DashboardMockData, TasData, TasNameCount, TasRequest } from '../types';
import RegionMap from './tas/RegionMap';
import DestinationMap from './tas/DestinationMap';
import RequestsTable from './tas/RequestsTable';
import SucLeaderboard from './tas/SucLeaderboard';

/* ---------- palette (validated reference palette, light mode) ---------- */
const C = {
  blue: '#257de0',
  blueTrack: '#dbeafc',
  orange: '#f47230',
  violet: '#6a4ce2',
  violetTrack: '#e7e2fb',
  red: '#ec4647',
  redTrack: '#fde3e3',
  gray: '#a1a1aa',
  grid: '#f1f1f4',
};
/** Status palette: reserved for request state, always shown with an icon and a label. */
const STATUS = { good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d', neutral: '#a1a1aa' };
const ON_FILL_DARK = '#0b0b0b';

const fmt = (n: number, digits = 0) =>
  n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pctOf = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

const statusStyle = (status: string): { color: string; icon: React.ElementType; onFill: string } => {
  const s = status.toLowerCase();
  if (/disapproved|denied|rejected/.test(s)) return { color: STATUS.critical, icon: XCircle, onFill: '#fff' };
  if (/approved/.test(s)) return { color: STATUS.good, icon: CheckCircle2, onFill: '#fff' };
  if (/cancel|withdraw/.test(s)) return { color: STATUS.neutral, icon: Ban, onFill: ON_FILL_DARK };
  if (/endorse/.test(s)) return { color: C.blue, icon: Send, onFill: '#fff' };
  if (/review/.test(s)) return { color: C.violet, icon: Search, onFill: '#fff' };
  if (/return/.test(s)) return { color: C.orange, icon: Undo2, onFill: ON_FILL_DARK };
  return { color: STATUS.warning, icon: Clock, onFill: ON_FILL_DARK };
};

/* ---------- shared building blocks ---------- */

function Card({
  title,
  subtitle,
  icon: Icon,
  children,
  className = '',
  action,
}: {
  title: string;
  subtitle?: React.ReactNode;
  icon?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className={`bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5 flex flex-col ${className}`}>
      <header className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            {Icon && <Icon className="h-4 w-4 text-zinc-500 shrink-0" />}
            {title}
          </h3>
          {subtitle && <p className="text-xs text-zinc-500 mt-1">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </section>
  );
}

function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  visual,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ElementType;
  accent: string;
  /** A small figure under the value: sparkline, meter or split. */
  visual?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-4 flex flex-col gap-2 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 truncate">{label}</span>
        <span className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${accent}14` }}>
          <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
        </span>
      </div>
      <div className="text-2xl font-bold tracking-tight text-zinc-950">{value}</div>
      {visual && <div className="h-7 flex items-end">{visual}</div>}
      {sub && <div className="text-xs text-zinc-500 leading-snug">{sub}</div>}
    </div>
  );
}

/** 12-point trend line in the de-emphasis gray, the latest point in the accent. */
function Sparkline({ values, accent, label }: { values: number[]; accent: string; label: string }) {
  if (values.length < 2) return null;
  const W = 120;
  const H = 26;
  const max = Math.max(1, ...values);
  const x = (i: number) => 4 + (i / (values.length - 1)) * (W - 8);
  const y = (v: number) => H - 4 - (v / max) * (H - 8);
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-7" preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke={C.gray} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(last)} cy={y(values[last])} r={4} fill={accent} stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** One ratio against its whole: the fill on a lighter step of the same hue. */
function Meter({ value, total, color, track, label }: { value: number; total: number; color: string; track: string; label: string }) {
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: track }} role="img" aria-label={label} title={label}>
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (value / Math.max(total, 1)) * 100)}%`, minWidth: value > 0 ? 4 : 0, backgroundColor: color }} />
    </div>
  );
}

type Part = { name: string; value: number; color: string; onFill?: string; icon?: React.ElementType };

/** Thin segmented bar, no text: the figures sit beside it. */
function ThinSplit({ parts, label }: { parts: Part[]; label: string }) {
  const visible = parts.filter(p => p.value > 0);
  return (
    <div className="w-full flex h-2 gap-[2px]" role="img" aria-label={label} title={label}>
      {visible.map(p => (
        <div key={p.name} className="h-full first:rounded-l-full last:rounded-r-full" style={{ flex: p.value, backgroundColor: p.color }} />
      ))}
    </div>
  );
}

/** Tall segmented bar: one whole split into parts, shares printed inside where they fit, names in the legend. */
function TallSplit({ parts, total, unit = 'requests' }: { parts: Part[]; total: number; unit?: string }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const visible = parts.filter(p => p.value > 0);
  if (!visible.length) return <EmptyNote />;
  return (
    <div className="space-y-3">
      <div className="flex h-7 w-full gap-[2px]" role="list">
        {visible.map(p => {
          const share = pctOf(p.value, total);
          return (
            <div
              key={p.name}
              role="listitem"
              tabIndex={0}
              aria-label={`${p.name}: ${fmt(p.value)} ${unit} (${share}%)`}
              title={`${p.name}: ${fmt(p.value)} ${unit} (${share}%)`}
              onMouseEnter={() => setHover(p.name)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.name)}
              onBlur={() => setHover(null)}
              className="h-full rounded flex items-center px-2 text-[11px] font-semibold transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              style={{
                flex: p.value,
                minWidth: 4,
                backgroundColor: p.color,
                color: p.onFill ?? '#fff',
                opacity: hover && hover !== p.name ? 0.4 : 1,
              }}
            >
              {/* Only print the share where it fits with padding. */}
              {share >= 8 ? `${share}%` : null}
            </div>
          );
        })}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
        {parts.map(p => {
          const Icon = p.icon;
          return (
            <li
              key={p.name}
              onMouseEnter={() => setHover(p.name)}
              onMouseLeave={() => setHover(null)}
              className={`flex items-center gap-1.5 text-xs ${p.value === 0 ? 'text-zinc-400' : 'text-zinc-700'}`}
            >
              {Icon ? <Icon className="h-3.5 w-3.5" style={{ color: p.color }} /> : <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: p.color }} />}
              {p.name}
              <span className="font-semibold text-zinc-900 tabular-nums">{fmt(p.value)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Ranked horizontal bar list (HTML) — handles long names better than an SVG axis. */
function BarList({
  items,
  color = C.blue,
  total,
  limit,
  selected,
  onSelect,
}: {
  items: TasNameCount[];
  color?: string;
  total?: number;
  limit?: number;
  /** Value (id or name) of the highlighted item; the rest are greyed (emphasis). */
  selected?: string;
  onSelect?: (item: TasNameCount) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const shown = limit && !expanded ? sorted.slice(0, limit) : sorted;
  const top = Math.max(1, ...sorted.map(i => i.count));
  const isSel = (i: TasNameCount) => !!selected && (i.id === selected || i.name === selected);

  if (!sorted.length) return <EmptyNote />;

  return (
    <div className="space-y-1">
      {shown.map(i => {
        const dim = !!selected && !isSel(i);
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-xs mb-1">
              <span className={`truncate ${dim ? 'text-zinc-400' : 'text-zinc-700'}`}>{i.name}</span>
              <span className={`tabular-nums font-semibold shrink-0 ${dim ? 'text-zinc-400' : 'text-zinc-900'}`}>
                {fmt(i.count)}
                {total ? <span className="text-zinc-400 font-normal ml-1.5">{pctOf(i.count, total)}%</span> : null}
              </span>
            </div>
            <div className="h-2 rounded-r bg-zinc-100 overflow-hidden">
              <div
                className="h-full rounded-r transition-all"
                style={{ width: `${(i.count / top) * 100}%`, backgroundColor: dim ? C.gray : color, opacity: dim ? 0.45 : 1, minWidth: i.count > 0 ? 4 : 0 }}
              />
            </div>
          </>
        );
        const tip = `${i.name}: ${fmt(i.count)}${total ? ` (${pctOf(i.count, total)}%)` : ''}`;
        return onSelect ? (
          <button
            key={i.name}
            type="button"
            title={tip}
            onClick={() => onSelect(i)}
            aria-pressed={isSel(i)}
            className={`block w-full text-left rounded-lg px-2 py-1.5 -mx-2 cursor-pointer transition-colors ${isSel(i) ? 'bg-indigo-50/70' : 'hover:bg-zinc-50'}`}
          >
            {body}
          </button>
        ) : (
          <div key={i.name} title={tip} className="py-1.5">
            {body}
          </div>
        );
      })}
      {limit && sorted.length > limit && (
        <button
          type="button"
          onClick={() => setExpanded(e => !e)}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer pt-1"
        >
          {expanded ? 'Show less' : `Show all ${sorted.length}`}
        </button>
      )}
    </div>
  );
}

function EmptyNote({ text = 'No data reported.' }: { text?: string }) {
  return <p className="text-xs text-zinc-400 italic py-6 text-center">{text}</p>;
}

const parseDate = (s: string) => {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
};
const fmtDay = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
/** Trip length as travelTo − travelFrom, the measure the API's avgDurationDays uses. */
const tripDays = (r: { travelFrom: string; travelTo: string }) => {
  const a = parseDate(r.travelFrom);
  const b = parseDate(r.travelTo);
  return a && b ? Math.max(0, Math.round((b.getTime() - a.getTime()) / 86_400_000)) : null;
};

/** A clean axis step for a max value: 1, 2, 5 × 10ⁿ. */
const niceStep = (max: number, ticks = 4) => {
  const raw = Math.max(1, max / ticks);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
};

/* ---------- sections ---------- */

/** Status of every request as one whole, plus how long decisions take. */
function RequestStanding({ tas, requests }: { tas: TasData; requests: TasRequest[] }) {
  const { stats, charts } = tas;
  const p = stats.processing;
  const statuses = charts.statusData.filter(s => s.value > 0);
  const total = statuses.reduce((s, i) => s + i.value, 0) || stats.total;

  // Decided outcomes first, then anything still open, cancelled last.
  const order = (name: string) => (/^approved/i.test(name) ? 0 : /disapproved|denied|rejected/i.test(name) ? 1 : /cancel|withdraw/i.test(name) ? 3 : 2);
  const parts: Part[] = [...statuses]
    .sort((a, b) => order(a.name) - order(b.name) || b.value - a.value)
    .map(s => {
      const st = statusStyle(s.name);
      return { name: s.name, value: s.value, color: st.color, onFill: st.onFill, icon: st.icon };
    });
  const openN = statuses.filter(s => order(s.name) === 2).reduce((a, s) => a + s.value, 0);
  if (!openN) parts.push({ name: 'In progress', value: 0, color: STATUS.warning, icon: Hourglass });

  // The same statuses split by travel type, from the individual requests.
  const byType = ['Official', 'Personal']
    .map(type => {
      const rs = requests.filter(r => new RegExp(type, 'i').test(r.travelType));
      return {
        type,
        total: rs.length,
        parts: parts.map(pt => ({ ...pt, value: rs.filter(r => r.status === pt.name).length })),
      };
    })
    .filter(t => t.total > 0);

  const measured = p.decisionsMeasured > 0;
  const timing = [
    { label: 'To approve', value: p.avgApprovalDays, color: STATUS.good },
    { label: 'To disapprove', value: p.avgDisapprovalDays, color: STATUS.critical },
  ].filter(t => t.value > 0);
  const timingMax = Math.max(1, p.maxDecisionDays, ...timing.map(t => t.value));

  return (
    <Card title="Where requests stand" icon={GitBranch} subtitle="Current status of every request" className="h-full">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <TallSplit parts={parts} total={total} />
          {byType.length > 0 && (
            <div className="pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2.5">By travel type</p>
              <div className="space-y-3">
                {byType.map(t => {
                  const approved = t.parts.find(pt => /^approved/i.test(pt.name))?.value ?? 0;
                  const disapproved = t.parts.find(pt => /disapproved|denied|rejected/i.test(pt.name))?.value ?? 0;
                  return (
                    <div key={t.type} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-xs">
                      <span className="text-zinc-700 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.type === 'Official' ? C.blue : C.orange }} />
                        {t.type}
                      </span>
                      <ThinSplit
                        parts={t.parts}
                        label={`${t.type}: ${t.parts.filter(pt => pt.value).map(pt => `${pt.value} ${pt.name.toLowerCase()}`).join(', ')}`}
                      />
                      <span className="tabular-nums text-zinc-500 w-44 text-right">
                        <span className="font-semibold text-zinc-900">{fmt(t.total)}</span> {t.total === 1 ? 'request' : 'requests'} ·{' '}
                        <span className="font-semibold text-zinc-900">{pctOf(approved, approved + disapproved)}%</span> approved
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {openN > 0 && p.avgDaysUnattended > 0 && (
            <p className={`text-xs flex items-center gap-1.5 ${p.avgDaysUnattended >= 30 ? 'text-amber-800' : 'text-zinc-600'}`}>
              {p.avgDaysUnattended >= 30 && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
              Open requests have waited {fmt(p.avgDaysUnattended, 1)} {p.unit} on average · longest {fmt(p.maxDaysUnattended)} {p.unit}
            </p>
          )}
        </div>

        <div className="lg:col-span-2 lg:border-l lg:border-zinc-100 lg:pl-6">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" />
            Time to decision
          </p>
          {measured ? (
            <div className="mt-3 space-y-2.5">
              {[...timing, { label: 'Longest', value: p.maxDecisionDays, color: C.gray }].map(t => (
                <div key={t.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-xs" title={`${t.label}: ${fmt(t.value, 1)} ${p.unit}`}>
                  <span className="text-zinc-600">{t.label}</span>
                  <div className="h-2 bg-zinc-100 rounded-r overflow-hidden">
                    <div className="h-full rounded-r" style={{ width: `${(t.value / timingMax) * 100}%`, minWidth: 4, backgroundColor: t.color }} />
                  </div>
                  <span className="tabular-nums font-semibold text-zinc-900 w-12 text-right">{fmt(t.value, 1)}</span>
                </div>
              ))}
              <p className="text-[11px] text-zinc-500 pt-1">
                In {p.unit}
                {p.decisionsWithoutHistory > 0 &&
                  ` · ${fmt(p.decisionsMeasured)} of ${fmt(p.decisionsMeasured + p.decisionsWithoutHistory)} decisions have timing history`}
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-400 italic mt-3">No decision timing recorded for these requests.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function MonthlyColumns({ months }: { months: TasNameCount[] }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const currentLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const counts = months.map(m => m.count);
  const max = Math.max(1, ...counts);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const peakIdx = counts.indexOf(Math.max(...counts));
  const lastIdx = months.length - 1;
  const avg = months.length ? counts.reduce((s, c) => s + c, 0) / months.length : 0;
  const short = (n: string) => n.replace(/^(\w{3})\w*\s(\d{2})(\d{2})$/, "$1 '$3");
  const PLOT_H = 200;

  return (
    <Card
      title="Requests per month"
      icon={CalendarDays}
      subtitle={
        months.length ? (
          <>
            Peak in <span className="font-semibold text-zinc-700">{months[peakIdx].name}</span> · average{' '}
            <span className="font-semibold text-zinc-700">{fmt(avg, 1)}</span> a month
          </>
        ) : undefined
      }
    >
      {!months.length ? (
        <EmptyNote />
      ) : (
        <div className="flex gap-2">
          {/* y-axis */}
          <div className="relative w-6 shrink-0 text-[10px] text-zinc-400 tabular-nums" style={{ height: PLOT_H }}>
            {ticks.map(t => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: PLOT_H - (t / top) * PLOT_H }}>{t}</span>
            ))}
          </div>
          <div className="flex-1 min-w-0">
            <div className="relative" style={{ height: PLOT_H }}>
              {ticks.map(t => (
                <div key={t} className="absolute inset-x-0 h-px" style={{ top: PLOT_H - (t / top) * PLOT_H, backgroundColor: t === 0 ? '#e4e4e7' : C.grid }} />
              ))}
              {/* average reference */}
              <div className="absolute inset-x-0 h-px bg-zinc-400 pointer-events-none" style={{ top: PLOT_H - (avg / top) * PLOT_H }}>
                <span className="absolute right-0 -top-4 text-[10px] text-zinc-500 bg-white/80 px-1">avg {fmt(avg, 1)}</span>
              </div>
              <div className="absolute inset-0 flex items-end">
                {months.map((m, i) => {
                  const partial = m.name === currentLabel;
                  const active = hover === i;
                  const labelled = i === peakIdx || i === lastIdx || active;
                  return (
                    <div
                      key={m.name}
                      className="relative flex-1 h-full flex items-end justify-center cursor-default"
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      tabIndex={0}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover(null)}
                      aria-label={`${m.name}${partial ? ' (month to date)' : ''}: ${m.count} requests`}
                    >
                      {labelled && (
                        <span
                          className="absolute text-[11px] font-semibold text-zinc-900 tabular-nums"
                          style={{ bottom: (m.count / top) * PLOT_H + 4 }}
                        >
                          {m.count}
                        </span>
                      )}
                      <div
                        className="w-full max-w-6 rounded-t transition-opacity"
                        style={{
                          height: Math.max(m.count > 0 ? 3 : 0, (m.count / top) * PLOT_H),
                          backgroundColor: C.blue,
                          opacity: hover !== null && !active ? 0.45 : partial ? 0.5 : 1,
                          backgroundImage: partial
                            ? 'repeating-linear-gradient(45deg, rgba(255,255,255,.55) 0 2px, transparent 2px 6px)'
                            : undefined,
                        }}
                      />
                      {active && (
                        <div className="absolute z-10 bottom-full mb-1 left-1/2 -translate-x-1/2 bg-white border border-zinc-200 shadow-lg rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap pointer-events-none">
                          <p className="font-semibold text-zinc-900">{m.name}{partial ? ' · month to date' : ''}</p>
                          <p className="text-zinc-600 tabular-nums">
                            {m.count} requests · {m.count >= avg ? '+' : ''}{fmt(m.count - avg, 1)} vs avg
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex mt-1.5">
              {months.map(m => (
                <span key={m.name} className="flex-1 text-center text-[10px] text-zinc-500 truncate">{short(m.name)}</span>
              ))}
            </div>
            {months.some(m => m.name === currentLabel) && (
              <p className="text-[10px] text-zinc-400 mt-2 flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: C.blue, opacity: 0.5, backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,.55) 0 2px, transparent 2px 6px)' }}
                />
                {currentLabel} is month to date
              </p>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

const TRIP_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: '1–3 days', min: 0, max: 3 },
  { label: '4–7 days', min: 4, max: 7 },
  { label: '8–14 days', min: 8, max: 14 },
  { label: '15+ days', min: 15, max: Infinity },
];

/** Who travels on what kind of trip: official/personal split, trip length and funding. */
function TravelProfile({ tas, requests }: { tas: TasData; requests: TasRequest[] }) {
  const { stats, charts } = tas;
  const typeParts: Part[] = [...charts.travelTypeData]
    .sort((a, b) => (/official/i.test(a.name) ? -1 : /official/i.test(b.name) ? 1 : 0))
    .map(t => ({
      name: t.name,
      value: t.value,
      color: /official/i.test(t.name) ? C.blue : C.orange,
      onFill: /official/i.test(t.name) ? '#fff' : ON_FILL_DARK,
    }));
  const typeTotal = typeParts.reduce((s, p) => s + p.value, 0);

  const lengths = requests.map(tripDays).filter((d): d is number => d !== null);
  const buckets = TRIP_BUCKETS.map(b => ({ ...b, count: lengths.filter(d => d >= b.min && d <= b.max).length }));
  const bucketMax = Math.max(1, ...buckets.map(b => b.count));

  return (
    <Card title="Travel profile" icon={Luggage} subtitle="Kind of trip, how long, and who pays">
      <div className="space-y-5">
        <TallSplit parts={typeParts} total={typeTotal} />

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3">
            <p className="text-[11px] text-zinc-500">Average trip</p>
            <p className="text-lg font-bold text-zinc-950">
              {stats.avgDurationDays > 0 ? fmt(stats.avgDurationDays, 1) : '—'}
              <span className="text-xs font-semibold text-zinc-500 ml-1">days</span>
            </p>
          </div>
          <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3">
            <p className="text-[11px] text-zinc-500">University-funded</p>
            <p className="text-lg font-bold text-zinc-950">
              {fmt(stats.funding.universityFunded)}
              <span className="text-xs font-semibold text-zinc-500 ml-1">{fmt(stats.funding.universityFundedRate)}%</span>
            </p>
          </div>
        </div>

        {lengths.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2">Trip length</p>
            <div className="space-y-1.5">
              {buckets.map(b => (
                <div key={b.label} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 text-xs" title={`${b.label}: ${b.count} trips (${pctOf(b.count, lengths.length)}%)`}>
                  <span className="text-zinc-600">{b.label}</span>
                  <div className="h-2 bg-zinc-100 rounded-r overflow-hidden">
                    <div className="h-full rounded-r" style={{ width: `${(b.count / bucketMax) * 100}%`, minWidth: b.count ? 4 : 0, backgroundColor: C.violet }} />
                  </div>
                  <span className="tabular-nums font-semibold text-zinc-900 text-right">{b.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function TravelList({ tas }: { tas: TasData }) {
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const items = [
    ...tas.travel.ongoing.map(t => ({ ...t, ongoing: true })),
    ...tas.travel.upcoming.map(t => ({ ...t, ongoing: false })),
  ];

  return (
    <Card title="Ongoing & upcoming travel" icon={PlaneTakeoff} subtitle="Trips under way and departures in the next 30 days, soonest first">
      {items.length ? (
        <ol className="relative">
          {items.map((t, i) => {
            const from = parseDate(t.travelFrom);
            const to = parseDate(t.travelTo);
            const days = from ? Math.round((from.getTime() - todayUtc) / 86400000) : null;
            const official = /official/i.test(t.travelType);
            const len = tripDays(t);
            return (
              <li key={t.referenceId || `${t.sucName}-${t.travelFrom}`} className="relative flex items-start gap-4 pb-4 last:pb-0">
                {/* timeline rail */}
                {i < items.length - 1 && <span className="absolute left-7 top-12 bottom-0 w-px bg-zinc-200" aria-hidden />}
                <div className={`w-14 shrink-0 text-center rounded-xl border py-1.5 ${t.ongoing ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-zinc-200'}`}>
                  {from ? (
                    <>
                      <p className={`text-[10px] font-semibold uppercase ${t.ongoing ? 'text-indigo-100' : 'text-zinc-500'}`}>
                        {from.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' })}
                      </p>
                      <p className={`text-lg font-bold leading-none ${t.ongoing ? '' : 'text-zinc-900'}`}>{from.getUTCDate()}</p>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-400">—</p>
                  )}
                </div>
                <div className="min-w-0 flex-1 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3.5 py-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-zinc-900 truncate" title={t.sucName}>{t.sucName}</p>
                    <span className="text-[11px] font-semibold text-zinc-700 tabular-nums shrink-0">
                      {t.ongoing ? 'In progress' : days === null ? '' : days <= 0 ? 'Departs today' : `in ${days} day${days === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-zinc-400" />
                      <span className="capitalize">{t.destination.toLowerCase()}</span>
                    </span>
                    {from && to && <span className="text-zinc-500">{fmtDay(from)} – {fmtDay(to)}{len !== null ? ` · ${len} days` : ''}</span>}
                    <span className="flex items-center gap-1 text-zinc-500">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: official ? C.blue : C.orange }} />
                      {official ? 'Official' : 'Personal'}
                    </span>
                  </p>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">{t.referenceId}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyNote text="No ongoing or upcoming travel." />
      )}
    </Card>
  );
}

/** How many requests specify a field: the share that the breakdown below it is based on. */
function Coverage({ specified, total }: { specified: number; total: number }) {
  return (
    <div className="mb-4 space-y-1.5">
      <Meter value={specified} total={total} color={C.violet} track={C.violetTrack} label={`${specified} of ${total} requests specified`} />
      <p className="text-[11px] text-zinc-500">
        Specified on <span className="font-semibold text-zinc-700">{fmt(specified)}</span> of {fmt(total)} requests ({pctOf(specified, total)}%) · bars below
        cover those only
      </p>
    </div>
  );
}

/* ---------- main view ---------- */

export default function TasDashboardView({
  data,
  office = '',
  pendingOffice = '',
  isLoading = false,
  onSelectOffice,
  onExportCsv,
}: {
  data: DashboardMockData;
  /** Approving office the shown data was fetched for ('' = all offices). */
  office?: string;
  /** Name of a newly selected office whose data hasn't replaced the shown data yet. */
  pendingOffice?: string;
  isLoading?: boolean;
  /** Filter the dashboard by an office (id, or name when the API sends no id); '' clears it. */
  onSelectOffice?: (office: string) => void;
  onExportCsv: () => void;
}) {
  const tas = data.tasData;

  if (!tas) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200/70 p-12 text-center">
        <CloudOff className="h-10 w-10 text-zinc-300 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-zinc-900">Travel Authority data is unavailable</h3>
        <p className="text-xs text-zinc-500 mt-1">The TAS endpoint could not be reached. Use “Sync Data” to try again.</p>
      </div>
    );
  }

  const { stats, charts } = tas;
  const decided = stats.approved + stats.disapproved;
  const oicTotal = charts.oicData.reduce((s, r) => s + r.count, 0);

  // A response filtered by office lists only that office among approving officials. If others
  // still have requests, the TAS API ignored ?office= and the figures cover every office.
  const isOffice = (o: TasNameCount) => o.id === office || o.name === office;
  const officeFilterIgnored = !!office && charts.oicData.some(o => !isOffice(o) && o.count > 0);
  const officeName = charts.oicData.find(isOffice)?.name ?? office;
  const shownScope = office ? officeName : 'all offices';
  const timingMissing = stats.processing.decisionsMeasured === 0;
  const allRequests = charts.allSucData.flatMap(s => s.requests);
  const nextTrip = tas.travel.upcoming
    .map(t => ({ ...t, from: parseDate(t.travelFrom) }))
    .filter(t => t.from)
    .sort((a, b) => a.from!.getTime() - b.from!.getTime())[0];

  // One notice, most urgent first: a selection still loading (or that failed to load), then a
  // response that ignored the filter, then which office the figures cover.
  const notice: { tone: 'info' | 'warn'; content: React.ReactNode } | null = pendingOffice
    ? isLoading
      ? {
          tone: 'info',
          content: (
            <>
              Loading <span className="font-semibold">{pendingOffice}</span>… figures below are still for{' '}
              <span className="font-semibold">{shownScope}</span>.
            </>
          ),
        }
      : {
          tone: 'warn',
          content: (
            <>
              <span className="font-semibold">Couldn&apos;t load {pendingOffice}.</span> Figures below are for{' '}
              <span className="font-semibold">{shownScope}</span>. Use “Sync Data” to try again.
            </>
          ),
        }
    : officeFilterIgnored
      ? {
          tone: 'warn',
          content: (
            <>
              <span className="font-semibold">TAS returned every office instead of only {officeName}.</span> Figures below
              cover all offices.
            </>
          ),
        }
      : office
        ? {
            tone: 'info',
            content: (
              <>
                Showing requests handled by <span className="font-semibold">{officeName}</span>.
              </>
            ),
          }
        : null;

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
            notice.tone === 'warn' ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-indigo-50/60 border-indigo-200 text-indigo-900'
          }`}
        >
          {notice.tone === 'warn' ? (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-px" />
          ) : pendingOffice ? (
            <RefreshCw className="h-4 w-4 text-indigo-600 shrink-0 mt-px animate-spin" />
          ) : (
            <Landmark className="h-4 w-4 text-indigo-600 shrink-0 mt-px" />
          )}
          <p className="flex-1">{notice.content}</p>
          {office && !pendingOffice && onSelectOffice && (
            <button type="button" onClick={() => onSelectOffice('')} className="font-semibold underline underline-offset-2 cursor-pointer shrink-0">
              Show all offices
            </button>
          )}
        </div>
      )}

      {/* Headline numbers — each detail section below breaks one of these down without repeating it */}
      <div className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 transition-opacity ${pendingOffice && isLoading ? 'opacity-60' : ''}`}>
        <StatTile
          label="Total requests"
          value={fmt(stats.total)}
          icon={FileText}
          accent={C.blue}
          visual={<Sparkline values={charts.monthData.map(m => m.count)} accent={C.blue} label="Requests per month, last 12 months" />}
          sub={stats.latestRefNo ? <>Latest <span className="font-mono">{stats.latestRefNo}</span></> : 'Last 12 months'}
        />
        <StatTile
          label="Approval rate"
          value={`${fmt(stats.approvalRate)}%`}
          icon={CheckCircle2}
          accent={STATUS.good}
          visual={
            <ThinSplit
              label={`${stats.approved} approved, ${stats.disapproved} disapproved`}
              parts={[
                { name: 'Approved', value: stats.approved, color: STATUS.good },
                { name: 'Disapproved', value: stats.disapproved, color: STATUS.critical },
              ]}
            />
          }
          sub={`${fmt(stats.approved)} approved · ${fmt(stats.disapproved)} disapproved of ${fmt(decided)} decided`}
        />
        <StatTile
          label="Awaiting action"
          value={fmt(stats.processing.openRequests)}
          icon={Hourglass}
          accent={STATUS.warning}
          sub={
            stats.processing.openRequests
              ? `${fmt(stats.pending)} pending · ${fmt(stats.endorsed)} endorsed${stats.underReview ? ` · ${fmt(stats.underReview)} in review` : ''}`
              : 'Nothing waiting on a decision'
          }
        />
        <StatTile
          label="Avg. decision time"
          value={
            timingMissing ? (
              <span className="text-zinc-400">—</span>
            ) : (
              <>
                {fmt(stats.processing.avgDecisionDays, 1)}
                <span className="text-sm font-semibold text-zinc-500 ml-1">{stats.processing.unit}</span>
              </>
            )
          }
          icon={Timer}
          accent={C.violet}
          sub={timingMissing ? 'No decision timing recorded' : 'From submission to decision'}
        />
        <StatTile
          label="Late submissions"
          value={fmt(stats.lateSubmissions.total)}
          icon={AlarmClock}
          accent={C.red}
          visual={
            <Meter
              value={stats.lateSubmissions.total}
              total={stats.total}
              color={C.red}
              track={C.redTrack}
              label={`${stats.lateSubmissions.rate}% of requests submitted late`}
            />
          }
          sub={`${fmt(stats.lateSubmissions.rate)}% of requests${stats.lateSubmissions.awaitingApproval ? ` · ${fmt(stats.lateSubmissions.awaitingApproval)} awaiting approval` : ''}`}
        />
        <StatTile
          label="Upcoming travel"
          value={fmt(stats.travel.upcoming30Days)}
          icon={PlaneTakeoff}
          accent={C.blue}
          sub={
            nextTrip?.from ? (
              <>
                Next: <span className="font-semibold text-zinc-700">{fmtDay(nextTrip.from)}</span>, <span className="capitalize">{nextTrip.destination.toLowerCase()}</span>
                {stats.travel.ongoing ? ` · ${fmt(stats.travel.ongoing)} travelling now` : ''}
              </>
            ) : (
              `Next 30 days${stats.travel.ongoing ? ` · ${fmt(stats.travel.ongoing)} travelling now` : ''}`
            )
          }
        />
      </div>

      {/* Status + approving offices */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 min-w-0">
          <RequestStanding tas={tas} requests={allRequests} />
        </div>
        <Card
          title="Approving office"
          icon={Landmark}
          subtitle={onSelectOffice ? 'Select an office to filter the dashboard' : `${fmt(oicTotal)} requests handled`}
        >
          <BarList
            items={charts.oicData}
            color={C.blue}
            total={oicTotal}
            selected={office || undefined}
            onSelect={onSelectOffice ? o => onSelectOffice(isOffice(o) ? '' : (o.id ?? o.name)) : undefined}
          />
        </Card>
      </div>

      {/* Volume over time + kind of travel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <MonthlyColumns months={charts.monthData} />
        </div>
        <TravelProfile tas={tas} requests={allRequests} />
      </div>

      {/* Geography: origin regions + destinations */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <RegionMap regions={charts.regionData} />
        </div>
        <div>
          <DestinationMap destinations={charts.destinationData} requests={allRequests} />
        </div>
      </div>

      {/* What's next + who submits late */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <TravelList tas={tas} />
        </div>
        <Card title="Late submissions by SUC" icon={AlarmClock} subtitle="SUCs that filed late most often">
          <BarList items={charts.lateSucData} color={C.red} />
        </Card>
      </div>

      {/* Purpose and role */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Purpose of travel" icon={Target}>
          <Coverage specified={stats.purposeAndRole.purposeSpecified} total={stats.total} />
          <BarList items={charts.purposeData} color={C.violet} />
        </Card>
        <Card title="President's role" icon={UserCheck}>
          <Coverage specified={stats.purposeAndRole.roleSpecified} total={stats.total} />
          <BarList items={charts.presidentRoleData} color={C.violet} />
        </Card>
      </div>

      {/* Every SUC, then every request */}
      <SucLeaderboard
        sucs={charts.allSucData.length ? charts.allSucData : charts.sucData.map(s => ({ ...s, requests: [] }))}
        total={stats.total}
        onExportCsv={onExportCsv}
      />
      <RequestsTable requests={allRequests} />

      <p className="text-[11px] text-zinc-400 text-right">
        Late submissions show the top SUCs reported by TAS; destinations, the SUC leaderboard and the request table cover
        every request. Source: Travel Authority System public dashboard API.
      </p>
    </div>
  );
}
