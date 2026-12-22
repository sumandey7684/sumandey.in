export interface NeonAnalyticsPoint {
  date: string;
  visitors: number;
}

export interface NeonAnalyticsSnapshot {
  rangeDays: 7 | 30;
  timezone: "UTC";
  since: string;
  until: string;
  uniqueVisitors: number;
  lifetimeVisits: number | null;
  todayVisitors: number;
  daily: NeonAnalyticsPoint[];
}
