import { DashboardMockData, KPI, TableData, TasData, TasNameCount, TasNameValue, TasSucDetail, TasSucItem, TasTravelItem } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const label = (d: any): string => String(d?.name ?? d?._id ?? d?.label ?? 'Unknown');

// The API has used both { _id, count } and { name, count | value } shapes; accept either.
const toCounts = (arr: unknown): TasNameCount[] =>
  Array.isArray(arr)
    ? arr.map(d => ({ name: label(d), count: num(d?.count ?? d?.value), ...(d?.id ? { id: String(d.id) } : {}) }))
    : [];

const toValues = (arr: unknown): TasNameValue[] =>
  Array.isArray(arr) ? arr.map(d => ({ name: label(d), value: num(d?.value ?? d?.count) })) : [];

const toSucs = (arr: unknown): TasSucItem[] =>
  Array.isArray(arr)
    ? arr.map(d => ({
        name: label(d),
        count: num(d?.count ?? d?.value),
        official: num(d?.official),
        personal: num(d?.personal),
      }))
    : [];

const toSucDetails = (arr: unknown): TasSucDetail[] =>
  Array.isArray(arr)
    ? arr.map(d => {
        const sucName = label(d);
        return {
          name: sucName,
          count: num(d?.count ?? d?.value),
          official: num(d?.official),
          personal: num(d?.personal),
          requests: Array.isArray(d?.requests)
            ? d.requests.map((r: any) => ({
                referenceId: String(r?.referenceId ?? ''),
                sucName,
                destination: String(r?.destination ?? ''),
                travelType: String(r?.travelType ?? ''),
                travelFrom: String(r?.travelFrom ?? ''),
                travelTo: String(r?.travelTo ?? ''),
                status: String(r?.status ?? ''),
              }))
            : [],
        };
      })
    : [];

const toTravel = (arr: unknown): TasTravelItem[] =>
  Array.isArray(arr)
    ? arr.map(d => ({
        referenceId: String(d?.referenceId ?? ''),
        sucName: String(d?.sucName ?? ''),
        destination: String(d?.destination ?? ''),
        travelType: String(d?.travelType ?? ''),
        travelFrom: String(d?.travelFrom ?? ''),
        travelTo: String(d?.travelTo ?? ''),
      }))
    : [];

export const isTasPayload = (p: unknown): boolean =>
  !!p && typeof p === 'object' && 'stats' in (p as object) && 'charts' in (p as object);

export function normalizeTas(payload: any): TasData {
  const s = payload?.stats ?? {};
  const c = payload?.charts ?? {};
  const t = payload?.travel ?? {};
  const proc = s.processing ?? {};
  const late = s.lateSubmissions ?? {};

  return {
    stats: {
      total: num(s.total),
      pending: num(s.pending),
      underReview: num(s.underReview),
      endorsed: num(s.endorsed),
      returned: num(s.returned),
      approved: num(s.approved),
      disapproved: num(s.disapproved),
      cancelled: num(s.cancelled),
      approvalRate: num(s.approvalRate),
      avgDurationDays: num(s.avgDurationDays),
      latestRefNo: s.latestRefNo,
      lateSubmissions: { total: num(late.total), awaitingApproval: num(late.awaitingApproval), rate: num(late.rate) },
      travel: { ongoing: num(s.travel?.ongoing), upcoming30Days: num(s.travel?.upcoming30Days) },
      processing: {
        unit: typeof proc.unit === 'string' && proc.unit.trim() ? proc.unit.trim() : 'days',
        avgDecisionDays: num(proc.avgDecisionDays),
        avgApprovalDays: num(proc.avgApprovalDays),
        avgDisapprovalDays: num(proc.avgDisapprovalDays),
        maxDecisionDays: num(proc.maxDecisionDays),
        // Older payloads lack this; assume the averages are measured when any are reported.
        decisionsMeasured: proc.decisionsMeasured === undefined
          ? (num(proc.avgDecisionDays) > 0 ? 1 : 0)
          : num(proc.decisionsMeasured),
        decisionsWithoutHistory: num(proc.decisionsWithoutHistory),
        openRequests: num(proc.openRequests),
        avgDaysUnattended: num(proc.avgDaysUnattended),
        maxDaysUnattended: num(proc.maxDaysUnattended),
      },
      funding: { universityFunded: num(s.funding?.universityFunded), universityFundedRate: num(s.funding?.universityFundedRate) },
      purposeAndRole: {
        purposeSpecified: num(s.purposeAndRole?.purposeSpecified),
        purposeUnspecified: num(s.purposeAndRole?.purposeUnspecified),
        roleSpecified: num(s.purposeAndRole?.roleSpecified),
        roleUnspecified: num(s.purposeAndRole?.roleUnspecified),
      },
    },
    travel: { ongoing: toTravel(t.ongoing), upcoming: toTravel(t.upcoming) },
    charts: {
      lateSucData: toCounts(c.lateSucData),
      regionData: toCounts(c.regionData),
      fundingData: toValues(c.fundingData),
      purposeData: toCounts(c.purposeData),
      presidentRoleData: toCounts(c.presidentRoleData),
      statusData: toValues(c.statusData),
      travelTypeData: toValues(c.travelTypeData),
      sucData: toSucs(c.sucData ?? c.SUCData),
      allSucData: toSucDetails(c.allSucData),
      destinationData: toCounts(c.destinationData),
      oicData: toCounts(c.oicData),
      monthData: toCounts(c.monthData),
    },
  };
}

export function parseTasPayload(payload: unknown): DashboardMockData {
  const tas = normalizeTas(payload);
  const { stats } = tas;
  const pct = (n: number) => (stats.total > 0 ? Math.round((n / stats.total) * 100) : 0);

  const kpis: KPI[] = [
    { label: 'Total Applications', value: stats.total },
    { label: 'Approved Requests', value: `${stats.approved} (${pct(stats.approved)}%)` },
    { label: 'Pending Requests', value: stats.pending },
    { label: 'Disapproved Requests', value: `${stats.disapproved} (${pct(stats.disapproved)}%)` },
  ];

  // SUC ranking table (and its CSV export). allSucData covers every SUC and carries each one's
  // requests, so status counts come from it; older payloads only have the top-N sucData.
  const sucs: TasSucDetail[] = tas.charts.allSucData.length
    ? tas.charts.allSucData
    : tas.charts.sucData.map(s => ({ ...s, requests: [] }));
  const withRequests = sucs.some(s => s.requests.length > 0);
  const statusCount = (s: TasSucDetail, re: RegExp) => s.requests.filter(r => re.test(r.status)).length;

  const table: TableData = {
    headers: [
      'Rank', 'State University / College', 'Total Requests', 'Official', 'Personal',
      ...(withRequests ? ['Approved', 'Disapproved', 'Cancelled'] : []),
      'Share of Total',
    ],
    rows: [...sucs]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .map((d, i) => ({
        'Rank': i + 1,
        'State University / College': d.name,
        'Total Requests': d.count,
        'Official': d.official,
        'Personal': d.personal,
        ...(withRequests
          ? {
              'Approved': statusCount(d, /^approved/i),
              'Disapproved': statusCount(d, /disapproved|denied|rejected/i),
              'Cancelled': statusCount(d, /cancel|withdraw/i),
            }
          : {}),
        'Share of Total': `${pct(d.count)}%`,
      })),
  };

  return { kpis, charts: [], table, tasData: tas };
}
