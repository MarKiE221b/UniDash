'use client';

import React from 'react';
import { GitBranch, Inbox, Hourglass, Gavel, CheckCircle2, XCircle, Clock, Send, Undo2, Search, Ban, ArrowRight, ArrowDown } from 'lucide-react';
import { TasData } from '../../types';

type Bucket = 'decided' | 'open' | 'cancelled';

const bucketOf = (status: string): Bucket => {
  const s = status.toLowerCase();
  if (/^approved|disapproved|denied|rejected/.test(s)) return 'decided';
  if (/cancel|withdraw/.test(s)) return 'cancelled';
  return 'open';
};

const statusStyle = (status: string): { color: string; icon: React.ElementType } => {
  const s = status.toLowerCase();
  if (/disapproved|denied|rejected/.test(s)) return { color: '#ec4647', icon: XCircle };
  if (/approved/.test(s)) return { color: '#008a17', icon: CheckCircle2 };
  if (/cancel|withdraw/.test(s)) return { color: '#a1a1aa', icon: Ban };
  if (/endorse/.test(s)) return { color: '#257de0', icon: Send };
  if (/review/.test(s)) return { color: '#6a4ce2', icon: Search };
  if (/return/.test(s)) return { color: '#f47230', icon: Undo2 };
  return { color: '#f2a600', icon: Clock };
};

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);
const days = (n: number) => `${n.toFixed(1)} days`;

function StageCard({
  icon: Icon,
  label,
  value,
  share,
  accent,
  children,
  footer,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  share?: string;
  accent: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex-1 min-w-0 rounded-xl border border-zinc-200 bg-white flex flex-col overflow-hidden">
      <div className="h-1" style={{ backgroundColor: accent }} />
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
          <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
          {label}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-zinc-950 tabular-nums">{value.toLocaleString()}</span>
          {share && <span className="text-xs text-zinc-500">{share}</span>}
        </div>
        {children && <div className="mt-3 space-y-2.5 flex-1">{children}</div>}
        {footer && <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-600">{footer}</div>}
      </div>
    </div>
  );
}

function StatusRow({ name, value, of, note }: { name: string; value: number; of: number; note?: string }) {
  const { color, icon: Icon } = statusStyle(name);
  return (
    <div title={`${name}: ${value} (${pct(value, of)}% of this stage)`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 min-w-0 text-zinc-700">
          <Icon className="h-3.5 w-3.5 shrink-0" style={{ color }} />
          <span className="truncate">{name}</span>
        </span>
        <span className="shrink-0 tabular-nums">
          <span className="font-semibold text-zinc-900">{value}</span>
          <span className="text-zinc-400 ml-1.5">{pct(value, of)}%</span>
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct(value, of)}%`, minWidth: value > 0 ? 4 : 0, backgroundColor: color }} />
      </div>
      {note && <p className="text-[11px] text-zinc-500 mt-1 pl-5">{note}</p>}
    </div>
  );
}

function Connector({ label }: { label?: string }) {
  return (
    <div className="flex lg:flex-col items-center justify-center gap-1.5 shrink-0 lg:w-24 py-1 lg:py-0">
      <ArrowRight className="hidden lg:block h-5 w-5 text-zinc-300" />
      <ArrowDown className="lg:hidden h-5 w-5 text-zinc-300" />
      {label && <span className="text-[11px] text-zinc-500 text-center leading-tight">{label}</span>}
    </div>
  );
}

export default function RequestPipeline({ tas }: { tas: TasData }) {
  const { stats, charts } = tas;
  const p = stats.processing;
  const statuses = charts.statusData.filter(s => s.value > 0);
  const total = statuses.reduce((s, i) => s + i.value, 0) || stats.total;
  if (!total) return null;

  const inBucket = (b: Bucket) => statuses.filter(s => bucketOf(s.name) === b).sort((a, c) => c.value - a.value);
  const open = inBucket('open');
  const decided = inBucket('decided');
  const cancelled = inBucket('cancelled');
  const sum = (xs: { value: number }[]) => xs.reduce((a, x) => a + x.value, 0);
  const openN = sum(open);
  const decidedN = sum(decided);
  const cancelledN = sum(cancelled);

  const decisionNote = (name: string) => {
    if (/disapproved/i.test(name) && p.avgDisapprovalDays) return `avg ${days(p.avgDisapprovalDays)} to disapprove`;
    if (/^approved/i.test(name) && p.avgApprovalDays) return `avg ${days(p.avgApprovalDays)} to approve`;
    return undefined;
  };

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-zinc-500" />
            Request pipeline
          </h3>
          <p className="text-xs text-zinc-500 mt-1">Where all {total.toLocaleString()} requests stand today</p>
        </div>
        <p className="text-xs text-zinc-600 sm:text-right max-w-md">
          <span className="font-semibold text-zinc-900">{pct(decidedN, total)}%</span> decided ·{' '}
          <span className="font-semibold text-zinc-900">{stats.approvalRate}%</span> of decisions approved
        </p>
      </header>

      <div className="flex flex-col lg:flex-row lg:items-stretch">
        <StageCard
          icon={Inbox}
          label="Submitted"
          value={total}
          accent="#52525b"
          footer={
            stats.latestRefNo ? (
              <>Latest <span className="font-mono text-zinc-800">{stats.latestRefNo}</span></>
            ) : undefined
          }
        >
          <p className="text-xs text-zinc-500 leading-relaxed">
            Travel authority requests filed by SUC presidents and officials.
          </p>
        </StageCard>

        <Connector label="review & endorsement" />

        <StageCard
          icon={Hourglass}
          label="In progress"
          value={openN}
          share={`${pct(openN, total)}% of requests`}
          accent="#f2a600"
          footer={
            openN > 0 && p.avgDaysUnattended ? (
              <span className={p.avgDaysUnattended >= 30 ? 'text-amber-700' : ''}>
                Waiting avg <span className="font-semibold">{days(p.avgDaysUnattended)}</span> · longest {p.maxDaysUnattended} days
              </span>
            ) : undefined
          }
        >
          {open.length ? (
            open.map(s => <StatusRow key={s.name} name={s.name} value={s.value} of={openN} />)
          ) : (
            <p className="text-xs text-zinc-400 italic">Nothing waiting.</p>
          )}
        </StageCard>

        <Connector label={p.avgDecisionDays ? `decision · avg ${days(p.avgDecisionDays)}` : 'decision'} />

        <StageCard
          icon={Gavel}
          label="Decided"
          value={decidedN}
          share={`${pct(decidedN, total)}% of requests`}
          accent="#4f46e5"
          footer={
            p.maxDecisionDays ? <>Longest decision took <span className="font-semibold">{days(p.maxDecisionDays)}</span></> : undefined
          }
        >
          {decided.map(s => (
            <StatusRow key={s.name} name={s.name} value={s.value} of={decidedN} note={decisionNote(s.name)} />
          ))}
        </StageCard>
      </div>

      {cancelledN > 0 && (
        <div className="mt-4 flex items-center gap-2 text-xs text-zinc-600 rounded-lg bg-zinc-50 border border-zinc-200 px-3 py-2">
          <Ban className="h-3.5 w-3.5 text-zinc-400" />
          <span>
            <span className="font-semibold text-zinc-900">{cancelledN}</span> cancelled ({pct(cancelledN, total)}%) and withdrawn before a decision
          </span>
        </div>
      )}
    </section>
  );
}
