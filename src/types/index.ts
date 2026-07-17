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

export interface DashboardMockData {
  kpis: KPI[];
  charts: ChartData[];
  table: TableData;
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
