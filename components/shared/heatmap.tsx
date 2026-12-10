"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/lib/utils";

export type HeatmapDay = {
  date: string;
  value: number;
};

type ActiveTooltip = {
  date: string;
  text: string;
  anchorX: number;
  anchorY: number;
  sticky: boolean;
};

const DAY_MS = 86_400_000;
const TOOLTIP_OFFSET_Y = 6;
const TOOLTIP_PADDING_X = 8;
const TOOLTIP_ARROW_INSET = 12;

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
  gridColumnStart,
  gridRowStart,
  isActive,
  tooltipId,
}: {
  date: string;
  value: number;
  level: 0 | 1 | 2 | 3 | 4 | null;
  showCounts: boolean;
  gridColumnStart?: number;
  gridRowStart?: number;
  isActive: boolean;
  tooltipId: string;
}) {
  const showNumber = showCounts && level !== null && value > 0;
  const description = cellDescription(date, value);
  const placementStyle = gridRowStart
    ? { gridColumnStart: gridColumnStart ?? 1, gridRowStart }
    : undefined;

  const cellClassName = cn(
    "inline-flex size-[16px] items-center justify-center rounded-full font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring",
    showNumber && value > 99 ? "text-[8px]" : "text-[10px]",
    level === null
      ? "border border-border bg-transparent"
      : LEVEL_CLASS[level],
  );

  if (level === null) {
    return (
      <span
        aria-hidden="true"
        className={cellClassName}
        style={placementStyle}
      />
    );
  }

  return (
    <button
      type="button"
      tabIndex={0}
      aria-label={description}
      aria-describedby={isActive ? tooltipId : undefined}
      data-heatmap-date={date}
      data-heatmap-desc={description}
      className={cellClassName}
      style={placementStyle}
    >
      {showNumber ? value : null}
    </button>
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
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const [activeTip, setActiveTip] = useState<ActiveTooltip | null>(null);

  const showForButton = (button: HTMLButtonElement, sticky: boolean) => {
    const wrapper = wrapperRef.current;
    const date = button.dataset.heatmapDate;
    const text = button.dataset.heatmapDesc;
    if (!wrapper || !date || !text) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const anchorX = buttonRect.left - wrapperRect.left + buttonRect.width / 2;
    const anchorY = buttonRect.top - wrapperRect.top - TOOLTIP_OFFSET_Y;

    setActiveTip((current) => {
      if (sticky && current?.sticky && current.date === date) {
        return null;
      }
      return { date, text, anchorX, anchorY, sticky };
    });
  };

  useLayoutEffect(() => {
    if (!activeTip) return;
    const wrapper = wrapperRef.current;
    const tip = tooltipRef.current;
    if (!wrapper || !tip) return;

    const containerWidth = wrapper.clientWidth;
    const tipWidth = tip.offsetWidth;
    const half = tipWidth / 2;
    const minLeft = Math.min(containerWidth / 2, TOOLTIP_PADDING_X + half);
    const maxLeft = Math.max(
      containerWidth / 2,
      containerWidth - TOOLTIP_PADDING_X - half,
    );
    const clamped = Math.min(maxLeft, Math.max(minLeft, activeTip.anchorX));
    tip.style.left = `${clamped}px`;

    const arrow = arrowRef.current;
    if (arrow) {
      const arrowLeft = Math.min(
        tipWidth - TOOLTIP_ARROW_INSET,
        Math.max(TOOLTIP_ARROW_INSET, activeTip.anchorX - clamped + half),
      );
      arrow.style.left = `${arrowLeft}px`;
    }
  }, [activeTip]);

  useEffect(() => {
    if (!activeTip?.sticky) return;

    const handleOutsidePointerDown = (event: globalThis.PointerEvent) => {
      if (
        wrapperRef.current &&
        event.target instanceof Node &&
        !wrapperRef.current.contains(event.target)
      ) {
        setActiveTip(null);
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown, {
      passive: true,
    });
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [activeTip?.sticky]);

  const findCellButton = (target: EventTarget | null): HTMLButtonElement | null => {
    if (!(target instanceof Element)) return null;
    return target.closest<HTMLButtonElement>("button[data-heatmap-desc]");
  };

  const handlePointerOver = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const button = findCellButton(event.target);
    if (!button) return;
    showForButton(button, false);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    setActiveTip((current) => (current?.sticky ? current : null));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    const button = findCellButton(event.target);
    if (!button) {
      setActiveTip(null);
      return;
    }
    showForButton(button, true);
  };

  const handleFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    const button = findCellButton(event.target);
    if (!button) return;
    showForButton(button, false);
  };

  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    setActiveTip(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && activeTip) {
      setActiveTip(null);
    }
  };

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

  const tooltipNode = activeTip ? (
    <div
      ref={tooltipRef}
      id={tooltipId}
      role="tooltip"
      className="pointer-events-none absolute z-50 w-max max-w-[calc(100%-16px)] -translate-x-1/2 -translate-y-full rounded-md border border-border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md"
      style={{
        left: `${activeTip.anchorX}px`,
        top: `${activeTip.anchorY}px`,
      }}
    >
      {activeTip.text}
      <span
        ref={arrowRef}
        aria-hidden="true"
        className="absolute top-full z-50 size-2.5 -translate-x-1/2 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground"
      />
    </div>
  ) : null;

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
        gridWidth,
        monthWidth,
        cells: monthCells,
      };
    });

    return (
      <div
        ref={wrapperRef}
        className="relative flex w-full min-w-0 flex-col gap-2"
        onPointerOver={handlePointerOver}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
        onKeyDown={handleKeyDown}
      >
        {tooltipNode}
        <div
          role="img"
          aria-label={label}
          className="min-w-0 overflow-x-auto pb-1"
          onScroll={() => setActiveTip(null)}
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
                  {group.cells.map((cell, dayIndex) => {
                    const slot = group.firstWeekday + dayIndex;
                    return (
                      <HeatmapCell
                        key={cell.date}
                        date={cell.date}
                        value={cell.value}
                        level={cell.level}
                        showCounts={showCounts}
                        gridColumnStart={Math.floor(slot / 7) + 1}
                        gridRowStart={(slot % 7) + 1}
                        isActive={activeTip?.date === cell.date}
                        tooltipId={tooltipId}
                      />
                    );
                  })}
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
    <div
      ref={wrapperRef}
      className="relative flex w-full min-w-0 flex-col gap-2"
      onPointerOver={handlePointerOver}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      onKeyDown={handleKeyDown}
    >
      {tooltipNode}
      <div
        role="img"
        aria-label={label}
        className="min-w-0 overflow-x-auto"
        onScroll={() => setActiveTip(null)}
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
                isActive={activeTip?.date === cell.date}
                tooltipId={tooltipId}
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
  );
}
