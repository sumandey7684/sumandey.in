"use client";

import { useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type HeatmapDay = {
  date: string;
  value: number;
};

const DAY_MS = 86_400_000;

const LEVEL_CLASS = [
  "bg-muted",
  "bg-blue-900",
  "bg-blue-700",
  "bg-blue-500",
  "bg-blue-400",
] as const;

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "UTC",
});

const DAY_LABEL = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function formatUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function quartile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const index = (sorted.length - 1) * fraction;
  const low = Math.floor(index);
  const high = Math.ceil(index);
  if (low === high) return sorted[low];
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
}

function levelForValue(
  value: number,
  q1: number,
  q2: number,
  q3: number,
): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  if (value <= q1) return 1;
  if (value <= q2) return 2;
  if (value <= q3) return 3;
  return 4;
}

function cellDescription(date: string, value: number): string {
  const formatted = DAY_LABEL.format(toUtcDate(date));
  if (value === 0) return `${formatted}: No contributions`;
  if (value === 1) return `${formatted}: 1 contribution`;
  return `${formatted}: ${value} contributions`;
}

function HeatmapCell({
  date,
  value,
  level,
  showCounts,
}: {
  date: string;
  value: number;
  level: 0 | 1 | 2 | 3 | 4 | null;
  showCounts: boolean;
}) {
  const [open, setOpen] = useState(false);
  const showNumber = showCounts && level !== null && value > 0;
  const description = cellDescription(date, value);

  const cellClassName = cn(
    "inline-flex size-[16px] items-center justify-center rounded-full font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring",
    showNumber && value > 99 ? "text-[8px]" : "text-[10px]",
    level === null
      ? "border border-border bg-transparent"
      : LEVEL_CLASS[level],
  );

  if (level === null) {
    return <span aria-hidden="true" className={cellClassName} />;
  }

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          tabIndex={0}
          aria-label={description}
          className={cellClassName}
          onPointerDown={(event) => {
            if (event.pointerType === "touch") {
              setOpen(true);
            }
          }}
        >
          {showNumber ? value : null}
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={6}
        collisionPadding={8}
        className="border border-border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md"
      >
        {description}
      </TooltipContent>
    </Tooltip>
  );
}

export function Heatmap({
  days,
  weeks = 53,
  label,
  showCounts = true,
  layout = "continuous",
}: {
  days: HeatmapDay[];
  weeks?: number;
  label: string;
  showCounts?: boolean;
  layout?: "continuous" | "monthly";
}) {
  const weekCount = Number.isFinite(weeks)
    ? Math.max(1, Math.floor(weeks))
    : 53;

  const valuesByDate = new Map<string, number>();
  let latest: string | null = null;
  for (const day of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date)) continue;
    const value =
      typeof day.value === "number" && Number.isFinite(day.value)
        ? Math.max(0, day.value)
        : 0;
    valuesByDate.set(day.date, value);
    if (!latest || day.date > latest) latest = day.date;
  }

  const end = toUtcDate(
    latest ?? new Date().toISOString().slice(0, 10),
  );
  const lastWeekSunday = addUtcDays(end, -end.getUTCDay());
  const gridStart = addUtcDays(lastWeekSunday, -(weekCount - 1) * 7);
  const endKey = formatUtc(end);

  const nonZero = [...valuesByDate.values()]
    .filter((value) => value > 0)
    .sort((a, b) => a - b);
  const q1 = quartile(nonZero, 0.25);
  const q2 = quartile(nonZero, 0.5);
  const q3 = quartile(nonZero, 0.75);

  if (layout === "monthly") {
    const CELL_SIZE = 16;
    const CELL_GAP = 2;
    const MONTH_GAP = 3;
    const MONTH_PAD_X = 4;
    const endYear = end.getUTCFullYear();
    const endMonth = end.getUTCMonth();

    const monthGroups = Array.from({ length: 12 }, (_, offset) => {
      const monthStart = new Date(
        Date.UTC(endYear, endMonth - (11 - offset), 1),
      );
      const year = monthStart.getUTCFullYear();
      const month = monthStart.getUTCMonth();
      const firstWeekday = monthStart.getUTCDay();
      const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const monthWeeks = Math.ceil((firstWeekday + daysInMonth) / 7);
      const trailingSpacers = monthWeeks * 7 - (firstWeekday + daysInMonth);
      const gridWidth =
        monthWeeks * CELL_SIZE + Math.max(0, monthWeeks - 1) * CELL_GAP;
      const monthWidth = gridWidth + MONTH_PAD_X * 2;
      const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

      const monthCells = Array.from({ length: daysInMonth }, (_, dayIndex) => {
        const date = formatUtc(new Date(Date.UTC(year, month, dayIndex + 1)));
        const afterEnd = date > endKey;
        const value = afterEnd ? 0 : (valuesByDate.get(date) ?? 0);
        const level = afterEnd ? null : levelForValue(value, q1, q2, q3);
        return { date, value, level };
      });

      return {
        key: monthKey,
        label: MONTH_LABEL.format(monthStart),
        firstWeekday,
        daysInMonth,
        monthWeeks,
        trailingSpacers,
        gridWidth,
        monthWidth,
        cells: monthCells,
      };
    });

    return (
      <TooltipProvider delayDuration={150}>
        <div className="flex w-full min-w-0 flex-col gap-2">
          <div
            role="img"
            aria-label={label}
            className="min-w-0 overflow-x-auto pb-1"
          >
            <div
              className="inline-flex items-start"
              style={{ columnGap: `${MONTH_GAP}px` }}
            >
              {monthGroups.map((group) => (
                <div
                  key={group.key}
                  data-month={group.key}
                  data-days={group.daysInMonth}
                  data-weeks={group.monthWeeks}
                  className="flex shrink-0 flex-col gap-1"
                  style={{
                    width: `${group.monthWidth}px`,
                    paddingInline: `${MONTH_PAD_X}px`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-full text-center font-mono text-[11px] leading-4 text-muted-foreground"
                  >
                    {group.label}
                  </span>
                  <div
                    className="grid grid-flow-col"
                    style={{
                      width: `${group.gridWidth}px`,
                      gridTemplateColumns: `repeat(${group.monthWeeks}, ${CELL_SIZE}px)`,
                      gridTemplateRows: `repeat(7, ${CELL_SIZE}px)`,
                      gap: `${CELL_GAP}px`,
                    }}
                  >
                    {Array.from({ length: group.firstWeekday }, (_, idx) => (
                      <span
                        key={`lead-${group.key}-${idx}`}
                        aria-hidden="true"
                        data-spacer="leading"
                        className="pointer-events-none size-[16px]"
                      />
                    ))}
                    {group.cells.map((cell) => (
                      <HeatmapCell
                        key={cell.date}
                        date={cell.date}
                        value={cell.value}
                        level={cell.level}
                        showCounts={showCounts}
                      />
                    ))}
                    {Array.from({ length: group.trailingSpacers }, (_, idx) => (
                      <span
                        key={`trail-${group.key}-${idx}`}
                        aria-hidden="true"
                        data-spacer="trailing"
                        className="pointer-events-none size-[16px]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-muted-foreground"
            aria-hidden="true"
          >
            <span>Less</span>
            {LEVEL_CLASS.map((className, level) => (
              <span
                key={level}
                className={cn("size-2.5 rounded-full", className)}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </TooltipProvider>
    );
  }

  const cells = Array.from({ length: weekCount * 7 }, (_, index) => {
    const date = formatUtc(addUtcDays(gridStart, index));
    const afterEnd = date > endKey;
    const value = afterEnd ? 0 : (valuesByDate.get(date) ?? 0);
    const level = afterEnd
      ? null
      : levelForValue(value, q1, q2, q3);
    return { date, value, level, column: Math.floor(index / 7) };
  });

  const months: { label: string; column: number }[] = [];
  for (const [index, cell] of cells.entries()) {
    if (cell.level === null) continue;
    const dayOfMonth = cell.date.slice(8, 10);
    if (index === 0 || dayOfMonth === "01") {
      const column = cell.column;
      if (
        months.length > 0 &&
        column - months[months.length - 1].column < 2
      ) {
        continue;
      }
      months.push({
        label: MONTH_LABEL.format(toUtcDate(cell.date)),
        column,
      });
    }
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex w-full min-w-0 flex-col gap-2">
        <div
          role="img"
          aria-label={label}
          className="min-w-0 overflow-x-auto"
        >
          <div
            className="inline-grid"
            style={{
              gridTemplateColumns: `repeat(${weekCount}, 16px)`,
              columnGap: "2px",
            }}
          >
            <div
              aria-hidden="true"
              className="col-span-full mb-1 grid h-4 items-end whitespace-nowrap font-mono text-[11px] text-muted-foreground"
              style={{
                gridTemplateColumns: `repeat(${weekCount}, 16px)`,
                columnGap: "2px",
              }}
            >
              {months.map((month) => (
                <span
                  key={`${month.column}-${month.label}`}
                  className="whitespace-nowrap"
                  style={{ gridColumn: month.column + 1 }}
                >
                  {month.label}
                </span>
              ))}
            </div>

            <div
              className="col-span-full grid grid-flow-col grid-rows-7 gap-[2px]"
              style={{
                gridTemplateColumns: `repeat(${weekCount}, 16px)`,
              }}
            >
              {cells.map((cell) => (
                <HeatmapCell
                  key={cell.date}
                  date={cell.date}
                  value={cell.value}
                  level={cell.level}
                  showCounts={showCounts}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-muted-foreground"
          aria-hidden="true"
        >
          <span>Less</span>
          {LEVEL_CLASS.map((className, level) => (
            <span
              key={level}
              className={cn("size-2.5 rounded-full", className)}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </TooltipProvider>
  );
}
