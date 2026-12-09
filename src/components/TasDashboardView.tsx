'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  FileText,
  CheckCircle2,
  Hourglass,
  PlaneTakeoff,
  AlarmClock,
  Timer,
  MapPin,
  Building2,
  Landmark,
  AlertTriangle,
  CalendarDays,
  Target,
  UserCheck,
  Wallet,
  CloudOff,
} from 'lucide-react';
import { DashboardMockData, TasData, TasNameCount } from '../types';
import DataTable from './DataTable';
import RequestPipeline from './tas/RequestPipeline';
import RegionMap from './tas/RegionMap';
import DestinationMap from './tas/DestinationMap';

/* ---------- palette (validated reference palette, light mode) ---------- */
const C = {
  blue: '#257de0',
  orange: '#f47230',
  aqua: '#00b894',
  yellow: '#f2a600',
  green: '#008a17',
  red: '#ec4647',
  violet: '#6a4ce2',
  gray: '#a1a1aa',
};

const fmt = (n: number, digits = 0) =>
  n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pctOf = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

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
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-4 flex flex-col gap-2 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 truncate">{label}</span>
        <span className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${accent}14` }}>
          <Icon className="h-4 w-4" style={{ color: accent }} />
        </span>
      </div>
      <div className="text-2xl font-bold tracking-tight text-zinc-950 tabular-nums">{value}</div>
      {sub && <div className="text-xs text-zinc-500 leading-snug">{sub}</div>}
    </div>
  );
}

/** 100% segmented bar with a labelled legend — every segment is named with its count and share. */
function SplitBar({ items, total }: { items: { name: string; value: number; color: string }[]; total: number }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const visible = items.filter(i => i.value > 0);
  return (
    <div className="space-y-4">
      <div className="flex h-3 w-full rounded-full overflow-hidden gap-[2px] bg-white">
        {visible.map(i => (
          <div
            key={i.name}
            title={`${i.name}: ${fmt(i.value)} (${pctOf(i.value, total)}%)`}
            onMouseEnter={() => setHover(i.name)}
            onMouseLeave={() => setHover(null)}
            className="h-full transition-opacity first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${(i.value / Math.max(total, 1)) * 100}%`,
              minWidth: 4,
              backgroundColor: i.color,
              opacity: hover && hover !== i.name ? 0.35 : 1,
            }}
          />
        ))}
      </div>
      <ul className="space-y-1.5">
        {items.map(i => (
          <li
            key={i.name}
            onMouseEnter={() => setHover(i.name)}
            onMouseLeave={() => setHover(null)}
            className={`flex items-center justify-between gap-3 text-xs rounded-md px-1.5 py-1 transition-colors ${hover === i.name ? 'bg-zinc-50' : ''}`}
          >
            <span className="flex items-center gap-2 min-w-0 text-zinc-700">
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: i.color }} />
              <span className="truncate">{i.name}</span>
            </span>
            <span className="tabular-nums text-zinc-900 font-semibold shrink-0">
              {fmt(i.value)} <span className="text-zinc-400 font-normal ml-1 w-9 inline-block text-right">{pctOf(i.value, total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bar list (HTML) — handles long names better than an SVG axis. */
function BarList({
  items,
  color = C.blue,
  max,
  total,
  limit,
  shortName,
}: {
  items: TasNameCount[];
  color?: string;
  max?: number;
  total?: number;
  limit?: number;
  shortName?: (n: string) => string;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const shown = limit && !expanded ? sorted.slice(0, limit) : sorted;
  const top = max ?? Math.max(1, ...sorted.map(i => i.count));

  if (!sorted.length) return <EmptyNote />;

  return (
    <div className="space-y-2.5">
      {shown.map(i => (
        <div key={i.name} className="group" title={`${i.name}: ${fmt(i.count)}${total ? ` (${pctOf(i.count, total)}%)` : ''}`}>
          <div className="flex items-baseline justify-between gap-3 text-xs mb-1">
            <span className="text-zinc-700 truncate group-hover:text-zinc-950">{shortName ? shortName(i.name) : i.name}</span>
            <span className="tabular-nums font-semibold text-zinc-900 shrink-0">
              {fmt(i.count)}
              {total ? <span className="text-zinc-400 font-normal ml-1.5">{pctOf(i.count, total)}%</span> : null}
            </span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all group-hover:brightness-110"
              style={{ width: `${(i.count / top) * 100}%`, backgroundColor: color, minWidth: i.count > 0 ? 4 : 0 }}
            />
          </div>
        </div>
      ))}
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

type TipEntry = { dataKey?: string | number; name?: string; value?: number; color?: string; payload?: { fullName?: string } };
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TipEntry[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-zinc-200 shadow-lg rounded-lg px-3 py-2 text-xs">
      <p className="font-semibold text-zinc-900 mb-1">{payload[0]?.payload?.fullName ?? label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-zinc-600">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-semibold text-zinc-900 tabular-nums">{fmt(p.value ?? 0)}</span>
        </p>
      ))}
    </div>
  );
}

const parseDate = (s: string) => {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
};
const fmtDay = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/* ---------- sections ---------- */

function MonthlyTrend({ months }: { months: TasNameCount[] }) {
  const now = new Date();
  const currentLabel = now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const data = months.map(m => ({
    name: m.name.replace(/ \d{4}$/, (y) => ` '${y.trim().slice(2)}`),
    fullName: m.name === currentLabel ? `${m.name} (month to date)` : m.name,
    count: m.count,
  }));
  const peak = months.reduce((a, b) => (b.count > a.count ? b : a), { name: '', count: 0 });
  const avg = months.length ? months.reduce((s, m) => s + m.count, 0) / months.length : 0;

  return (
    <Card
      title="Applications per month"
      icon={CalendarDays}
      subtitle={
        months.length ? (
          <>
            Peak: <span className="font-semibold text-zinc-700">{peak.name}</span> ({peak.count}) · Average{' '}
            <span className="font-semibold text-zinc-700">{fmt(avg, 1)}</span> per month
          </>
        ) : undefined
      }
    >
      {data.length ? (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="tasMonth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.blue} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={C.blue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#f1f1f4" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={{ stroke: '#e4e4e7' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#d4d4d8' }} />
              <Area
                type="monotone"
                dataKey="count"
                name="Applications"
                stroke={C.blue}
                strokeWidth={2}
                fill="url(#tasMonth)"
                dot={{ r: 3, fill: C.blue, stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyNote />
      )}
    </Card>
  );
}

function SucStackedChart({ tas }: { tas: TasData }) {
  const data = [...tas.charts.sucData]
    .sort((a, b) => b.count - a.count)
    .map(d => ({
      name: d.name.length > 34 ? `${d.name.slice(0, 33)}…` : d.name,
      fullName: d.name,
      official: d.official,
      personal: d.personal,
    }));

  return (
    <Card
      title="Top SUCs by travel requests"
      icon={Building2}
      subtitle="Split by official and personal travel"
      action={
        <div className="flex items-center gap-3 text-[11px] text-zinc-600 shrink-0">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: C.blue }} />Official</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: C.orange }} />Personal</span>
        </div>
      }
    >
      {data.length ? (
        <div style={{ height: Math.max(220, data.length * 36) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={8}>
              <CartesianGrid horizontal={false} stroke="#f1f1f4" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={230} tick={{ fontSize: 11, fill: '#3f3f46' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f4f4f5' }} />
              <Bar dataKey="official" name="Official" stackId="a" fill={C.blue} stroke="#fff" strokeWidth={1} />
              <Bar dataKey="personal" name="Personal" stackId="a" fill={C.orange} stroke="#fff" strokeWidth={1} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyNote />
      )}
    </Card>
  );
}

function ProcessingPanel({ tas }: { tas: TasData }) {
  const p = tas.stats.processing;
  const rows = [
    { label: 'Average time to decision', value: p.avgDecisionDays },
    { label: 'Average time to approval', value: p.avgApprovalDays },
    { label: 'Average time to disapproval', value: p.avgDisapprovalDays },
    { label: 'Longest decision', value: p.maxDecisionDays },
  ];
  const max = Math.max(1, ...rows.map(r => r.value));
  const stale = p.avgDaysUnattended >= 30;

  return (
    <Card title="Processing time" icon={Timer} subtitle="Days from submission to decision">
      <div className="space-y-3">
        {rows.map(r => (
          <div key={r.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-700">{r.label}</span>
              <span className="font-semibold text-zinc-900 tabular-nums">{fmt(r.value, 1)} days</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, backgroundColor: C.violet, minWidth: 4 }} />
            </div>
          </div>
        ))}
      </div>

      <div className={`mt-5 rounded-xl p-3.5 border ${stale ? 'bg-amber-50/60 border-amber-200' : 'bg-zinc-50 border-zinc-200'}`}>
        <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
          {stale && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
          {fmt(p.openRequests)} open requests {stale && <span className="text-amber-700 font-medium">· need attention</span>}
        </p>
        <div className="grid grid-cols-2 gap-3 mt-2.5">
          <div>
            <p className="text-[11px] text-zinc-500">Avg. days unattended</p>
            <p className="text-lg font-bold text-zinc-950 tabular-nums">{fmt(p.avgDaysUnattended, 1)}</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">Longest unattended</p>
            <p className="text-lg font-bold text-zinc-950 tabular-nums">{fmt(p.maxDaysUnattended)}</p>
          </div>
        </div>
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
    <Card
      title="Ongoing & upcoming travel"
      icon={PlaneTakeoff}
      subtitle={`${tas.stats.travel.ongoing} ongoing · ${tas.stats.travel.upcoming30Days} departing in the next 30 days`}
    >
      {items.length ? (
        <ul className="divide-y divide-zinc-100">
          {items.map(t => {
            const from = parseDate(t.travelFrom);
            const to = parseDate(t.travelTo);
            const days = from ? Math.round((from.getTime() - todayUtc) / 86400000) : null;
            const official = /official/i.test(t.travelType);
            return (
              <li key={t.referenceId || `${t.sucName}-${t.travelFrom}`} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <div className="w-14 shrink-0 text-center rounded-lg bg-zinc-50 border border-zinc-200 py-1.5">
                  {from ? (
                    <>
                      <p className="text-[10px] font-semibold uppercase text-zinc-500">{from.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' })}</p>
                      <p className="text-lg font-bold text-zinc-900 leading-none">{from.getUTCDate()}</p>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-400">—</p>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-900 truncate" title={t.sucName}>{t.sucName}</p>
                  <p className="text-xs text-zinc-600 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 text-zinc-400" />
                    <span className="capitalize">{t.destination.toLowerCase()}</span>
                    {from && to && <span className="text-zinc-400">· {fmtDay(from)} – {fmtDay(to)}</span>}
                  </p>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">{t.referenceId}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                    style={{
                      color: official ? C.blue : '#c2410c',
                      borderColor: official ? `${C.blue}40` : '#fdba7480',
                      backgroundColor: official ? `${C.blue}0d` : '#fff7ed',
                    }}
                  >
                    {official ? 'Official' : 'Personal'}
                  </span>
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {t.ongoing ? 'In progress' : days === null ? '' : days <= 0 ? 'Departs today' : `in ${days} day${days === 1 ? '' : 's'}`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyNote text="No ongoing or upcoming travel." />
      )}
    </Card>
  );
}

/* ---------- main view ---------- */

export default function TasDashboardView({
  data,
  onExportCsv,
}: {
  data: DashboardMockData;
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

  const travelTypeItems = [...charts.travelTypeData]
    .sort((a, b) => (/official/i.test(a.name) ? -1 : /official/i.test(b.name) ? 1 : 0))
    .map(t => ({ ...t, color: /official/i.test(t.name) ? C.blue : C.orange }));
  const travelTypeTotal = travelTypeItems.reduce((s, i) => s + i.value, 0);

  const fundingItems = charts.fundingData.map((f, i) => ({ ...f, color: i === 0 ? C.aqua : C.gray }));
  const fundingTotal = fundingItems.reduce((s, i) => s + i.value, 0);

  const oicTotal = charts.oicData.reduce((s, r) => s + r.count, 0);

  return (
    <div className="space-y-6">
      {/* KPI tiles */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatTile
          label="Total requests"
          value={fmt(stats.total)}
          icon={FileText}
          accent={C.blue}
          sub={stats.latestRefNo ? <>Latest <span className="font-mono">{stats.latestRefNo}</span></> : undefined}
        />
        <StatTile
          label="Approval rate"
          value={`${fmt(stats.approvalRate)}%`}
          icon={CheckCircle2}
          accent={C.green}
          sub={`${fmt(stats.approved)} approved · ${fmt(stats.disapproved)} disapproved of ${fmt(decided)} decided`}
        />
        <StatTile
          label="Awaiting action"
          value={fmt(stats.processing.openRequests)}
          icon={Hourglass}
          accent={C.yellow}
          sub={`${fmt(stats.pending)} pending · ${fmt(stats.endorsed)} endorsed${stats.underReview ? ` · ${fmt(stats.underReview)} in review` : ''}`}
        />
        <StatTile
          label="Avg. decision time"
          value={<>{fmt(stats.processing.avgDecisionDays, 1)}<span className="text-sm font-semibold text-zinc-500 ml-1">days</span></>}
          icon={Timer}
          accent={C.violet}
          sub={`Longest: ${fmt(stats.processing.maxDecisionDays, 1)} days`}
        />
        <StatTile
          label="Late submissions"
          value={fmt(stats.lateSubmissions.total)}
          icon={AlarmClock}
          accent={C.red}
          sub={`${fmt(stats.lateSubmissions.rate)}% of requests · ${fmt(stats.lateSubmissions.awaitingApproval)} awaiting approval`}
        />
        <StatTile
          label="Upcoming travel"
          value={fmt(stats.travel.upcoming30Days)}
          icon={PlaneTakeoff}
          accent={C.aqua}
          sub={`Next 30 days · ${fmt(stats.travel.ongoing)} ongoing now`}
        />
      </div>

      {/* Pipeline */}
      <RequestPipeline tas={tas} />

      {/* Trend + travel type / funding */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <MonthlyTrend months={charts.monthData} />
        </div>
        <div className="flex flex-col gap-6">
          <Card title="Travel type" icon={PlaneTakeoff} subtitle={`${fmt(travelTypeTotal)} requests`}>
            {travelTypeItems.length ? <SplitBar items={travelTypeItems} total={travelTypeTotal} /> : <EmptyNote />}
          </Card>
          <Card
            title="Source of funds"
            icon={Wallet}
            subtitle={`${fmt(stats.funding.universityFundedRate)}% funded by the university`}
          >
            {fundingItems.length ? <SplitBar items={fundingItems} total={fundingTotal} /> : <EmptyNote />}
          </Card>
        </div>
      </div>

      {/* Geography: origin regions + destinations */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <RegionMap regions={charts.regionData} />
        </div>
        <div>
          <DestinationMap destinations={charts.destinationData} />
        </div>
      </div>

      {/* SUCs + processing */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <SucStackedChart tas={tas} />
        </div>
        <ProcessingPanel tas={tas} />
      </div>

      {/* Upcoming travel + late submissions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <TravelList tas={tas} />
        </div>
        <Card title="Late submissions by SUC" icon={AlarmClock} subtitle={`${fmt(stats.lateSubmissions.total)} late in total`}>
          <BarList items={charts.lateSucData} color={C.red} />
        </Card>
      </div>

      {/* Purpose, role, approvers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card
          title="Purpose of travel"
          icon={Target}
          subtitle={`Specified on ${fmt(stats.purposeAndRole.purposeSpecified)} of ${fmt(stats.total)} requests`}
        >
          <BarList items={charts.purposeData} color={C.violet} />
        </Card>
        <Card
          title="President's role"
          icon={UserCheck}
          subtitle={`Specified on ${fmt(stats.purposeAndRole.roleSpecified)} of ${fmt(stats.total)} requests`}
        >
          <BarList items={charts.presidentRoleData} color={C.violet} />
        </Card>
        <Card title="Approving official" icon={Landmark} subtitle={`${fmt(oicTotal)} requests handled`}>
          <BarList items={charts.oicData} color={C.blue} total={oicTotal} />
        </Card>
      </div>

      {/* SUC ranking table */}
      {data.table.rows.length > 0 && (
        <DataTable data={data.table} title="SUC travel request ranking" onExportCsv={onExportCsv} />
      )}

      <p className="text-[11px] text-zinc-400 text-right">
        SUC and destination lists show the top entries reported by TAS. Source: Travel Authority System public dashboard API.
      </p>
    </div>
  );
}
