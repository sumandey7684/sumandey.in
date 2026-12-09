export type ActivityDay = {
  date: string;
  value: number;
};

export const DAY_MS = 86_400_000;

function parseIsoUtcMs(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) ? null : ms;
}

export function currentStreak(
  days: ActivityDay[],
  referenceToday?: string,
): number {
  if (days.length === 0) return 0;

  const todayMs =
    (referenceToday ? parseIsoUtcMs(referenceToday) : null) ??
    Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate(),
    );
  const today = new Date(todayMs).toISOString().slice(0, 10);
  const yesterday = new Date(todayMs - DAY_MS).toISOString().slice(0, 10);

  let index = days.length - 1;
  if (days[index].date === today && days[index].value <= 0) index -= 1;
  if (index < 0) return 0;
  if (days[index].date !== today && days[index].date !== yesterday) return 0;
  if (days[index].value <= 0) return 0;

  let streak = 0;
  for (; index >= 0; index -= 1) {
    if (days[index].value <= 0) break;
    streak += 1;
  }
  return streak;
}

export function longestStreak(days: ActivityDay[]): number {
  let best = 0;
  let run = 0;
  for (const day of days) {
    if (day.value > 0) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

export function buildLast365Days(
  totals: Map<string, number>,
  referenceToday?: string,
): ActivityDay[] {
  const today = new Date();
  const end =
    (referenceToday ? parseIsoUtcMs(referenceToday) : null) ??
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate(),
    );
  const start = end - 364 * DAY_MS;
  const days: ActivityDay[] = [];

  for (let time = start; time <= end; time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push({ date, value: totals.get(date) ?? 0 });
  }

  return days;
}

export function mergeActivityDays(
  sources: Array<ActivityDay[] | null | undefined>,
): ActivityDay[] {
  const totals = new Map<string, number>();
  let latestDate: string | undefined;

  for (const days of sources) {
    if (!days) continue;
    for (const day of days) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date)) continue;
      const value =
        typeof day.value === "number" && Number.isFinite(day.value)
          ? Math.max(0, day.value)
          : 0;
      totals.set(day.date, (totals.get(day.date) ?? 0) + value);
      if (!latestDate || day.date > latestDate) {
        latestDate = day.date;
      }
    }
  }

  const utcToday = new Date().toISOString().slice(0, 10);
  const endDate =
    latestDate && latestDate > utcToday ? latestDate : utcToday;

  return buildLast365Days(totals, endDate);
}
