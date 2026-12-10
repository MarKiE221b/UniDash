export interface KPI {
  label: string;
  value: string | number;
  change?: number; // percentage change, e.g., 5.4 or -2.1
  trend?: 'up' | 'down' | 'neutral';
}

export interface ChartDataset {
  label: string;
  data: number[];
  color?: string; // Optional hex or Tailwind color class hint
}

export interface ChartData {
  title: string;
  type: 'line' | 'bar' | 'pie' | 'horizontal-bar';
  labels: string[];
  datasets: ChartDataset[];
}

export interface TableData {
  headers: string[];
  rows: Record<string, string | number>[];
}

export interface BpmsRegionProcessingItem {
  regionCode: string;
  regionCodeShort: string;
  regionName: string;
  totalApplications: number;
  processedApplications: number;
  daily: {
    avgPerDay: number;
    todayProcessed: number;
    maxPerDay: number;
  };
  monthly: {
    avgPerMonth: number;
    currentMonthProcessed: number;
  };
  yearly: {
    avgPerYear: number;
  };
}

export interface BpmsRegionSlotItem {
  regionCode: string;
  regionName: string;
  applicants: number;
  submittedToRegion: number;
  sendLimit: number;
  totalSlots: number;
}

export interface EAgendaSubmissionStat {
  scheduled: number;
  uploaded: number;
  pending: number;
  complianceRate: number;
  uploadedSucs: string[];
  pendingSucs: string[];
}

export interface EAgendaMeetingEntry {
  key: string;
  label: string;
  monthRange?: string;
  agendas: EAgendaSubmissionStat;
  minutes: EAgendaSubmissionStat;
}

export interface EAgendaLeadershipSuc {
  abbreviation: string;
  sucName: string;
  region: string;
  president: string;
}

export interface EAgendaLeadershipItem {
  occCode: string;
  chedOfficial: string;
  section: string;
  activeSucsCount: number;
  sucs: EAgendaLeadershipSuc[];
}

export interface EAgendaComplianceStatus {
  agenda: string;
  minutes: string;
}

export interface EAgendaSucItem {
  abbreviation: string;
  sucName: string;
  region: string;
  president: string;
  occCode: string;
  chedOfficial: string;
  section: string;
  pastOccCodes: string[];
  compliance: {
    regular: Record<string, EAgendaComplianceStatus>;
    special: Record<string, EAgendaComplianceStatus>;
  };
}

export interface EAgendaData {
  year: number;
  occCode: string;
  suc?: string;
  generatedAt?: string;
  summary: {
    activeSucs: number;
    totalRegularScheduled: number;
    totalRegularUploaded: number;
    totalRegularPending: number;
    overallComplianceRate: number;
  };
  regularMeetings: EAgendaMeetingEntry[];
  specialMeetings: EAgendaMeetingEntry[];
  leadership: EAgendaLeadershipItem[];
  sucs: EAgendaSucItem[];
}

// Travel Authority System (TAS) public dashboard payload
export interface TasNameCount { name: string; count: number; id?: string }
export interface TasNameValue { name: string; value: number }
export interface TasSucItem extends TasNameCount { official: number; personal: number }
/** One travel authority request, as listed under each SUC in allSucData. */
export interface TasRequest {
  referenceId: string;
  sucName: string;
  destination: string;
  travelType: string;
  travelFrom: string;
  travelTo: string;
  status: string;
}
export interface TasSucDetail extends TasSucItem { requests: TasRequest[] }
export interface TasTravelItem {
  referenceId: string;
  sucName: string;
  destination: string;
  travelType: string;
  travelFrom: string;
  travelTo: string;
}

export interface TasData {
  stats: {
    total: number;
    pending: number;
    underReview: number;
    endorsed: number;
    returned: number;
    approved: number;
    disapproved: number;
    cancelled: number;
    approvalRate: number;
    avgDurationDays: number;
    latestRefNo?: string;
    lateSubmissions: { total: number; awaitingApproval: number; rate: number };
    travel: { ongoing: number; upcoming30Days: number };
    processing: {
      /** Unit of every *Days figure here, e.g. "working days". */
      unit: string;
      avgDecisionDays: number;
      avgApprovalDays: number;
      avgDisapprovalDays: number;
      maxDecisionDays: number;
      /** Decisions with status history, i.e. the ones the averages above are based on. */
      decisionsMeasured: number;
      decisionsWithoutHistory: number;
      openRequests: number;
      avgDaysUnattended: number;
      maxDaysUnattended: number;
    };
    funding: { universityFunded: number; universityFundedRate: number };
    purposeAndRole: {
      purposeSpecified: number;
      purposeUnspecified: number;
      roleSpecified: number;
      roleUnspecified: number;
    };
  };
  travel: { ongoing: TasTravelItem[]; upcoming: TasTravelItem[] };
  charts: {
    lateSucData: TasNameCount[];
    regionData: TasNameCount[];
    fundingData: TasNameValue[];
    purposeData: TasNameCount[];
    presidentRoleData: TasNameCount[];
    statusData: TasNameValue[];
    travelTypeData: TasNameValue[];
    sucData: TasSucItem[];
    /** Every SUC with its individual requests (sucData is only the top entries). */
    allSucData: TasSucDetail[];
    destinationData: TasNameCount[];
    oicData: TasNameCount[];
    monthData: TasNameCount[];
  };
}

export interface DashboardMockData {
  kpis: KPI[];
  charts: ChartData[];
  table: TableData;
  // e-Agenda Specific optional properties
  eAgendaData?: EAgendaData;
  // TAS specific: normalized raw payload
  tasData?: TasData;
  // BPMS Specific optional properties
  bpmsData?: {
    statCards?: {
      totalApplications: number;
      initiallyAccepted: number;
      avgScore: number;
      awardsCount: number;
      financialBenefit: number;
      specialEquityCount: number;
    };
    applicationStatuses?: { status: string; count: number }[];
    evaluationStatuses?: { status: string; count: number }[];
    awardStatuses?: { status: string; count: number }[];
    topPrograms?: { name: string; count: number }[];
    topSchools?: { name: string; count: number }[];
    regionDistribution?: { regionCode: string; regionName: string; count: number; evaluatedCount: number }[];
    specialGroups?: { label: string; count: number }[];
    regionProcessing?: {
      nationalSummary: {
        avgDailyProcessing: number;
        avgMonthlyProcessing: number;
        totalYearlyProcessing: number;
      };
      regions: BpmsRegionProcessingItem[];
    };
    regionSlots?: {
      calendar: { academicYear: string; semester: string; status: string };
      regions: BpmsRegionSlotItem[];
    };
    trendData?: {
      hour: { period: string; count: number }[];
      day: { period: string; count: number }[];
      month: { period: string; count: number }[];
      year: { period: string; count: number }[];
    };
  };
}

export interface System {
  id: string;
  name: string;
  description: string;
  status: 'online' | 'offline' | 'syncing';
  apiUrl?: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  mockData: DashboardMockData;
}

export interface Office {
  id: string;
  name: string;
  description: string;
  systems: System[];
}

