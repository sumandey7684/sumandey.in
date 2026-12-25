export interface NeonAnalyticsPoint {
  date: string;
  visitors: number;
}

export interface NeonLatestVisit {
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  visitedAt: string;
}

export interface NeonAnalyticsSnapshot {
  rangeDays: 7 | 30;
  timezone: "Asia/Kolkata";
  since: string;
  until: string;
  uniqueVisitors: number;
  rangeVisitors: number;
  lifetimeVisits: number | null;
  todayVisitors: number;
  daily: NeonAnalyticsPoint[];
  latestVisit: NeonLatestVisit | null;
}
