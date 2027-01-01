"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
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

const LEVEL_TEXT_CLASS = [
  "text-foreground",
  "text-white",
  "text-white",
  "text-slate-950",
  "text-slate-950",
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
  cellId,
  date,
  value,
  description,
  level,
  showCounts,
  gridColumnStart,
  gridRowStart,
  isActive,
  isKeyboardCurrent,
  tooltipId,
}: {
  cellId: string;
  date: string;
  value: number;
  description: string;
  level: 0 | 1 | 2 | 3 | 4 | null;
  showCounts: boolean;
  gridColumnStart?: number;
  gridRowStart?: number;
  isActive: boolean;
  isKeyboardCurrent: boolean;
  tooltipId: string;
}) {
  const showNumber = showCounts && level !== null && value > 0;
  const placementStyle = gridRowStart
    ? { gridColumnStart: gridColumnStart ?? 1, gridRowStart }
    : undefined;

  const cellClassName = cn(
    "inline-flex size-[16px] select-none items-center justify-center rounded-full font-medium",
    showNumber && value > 99 ? "text-[8px]" : "text-[10px]",
    level === null
      ? "border border-border bg-transparent"
      : [LEVEL_CLASS[level], LEVEL_TEXT_CLASS[level]],
    isKeyboardCurrent &&
      "ring-2 ring-ring ring-offset-1 ring-offset-background",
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
    <span
      id={cellId}
      role="option"
      aria-selected={isKeyboardCurrent}
      aria-label={description}
      aria-describedby={isActive ? tooltipId : undefined}
      data-heatmap-date={date}
      data-heatmap-desc={description}
      className={cellClassName}
      style={placementStyle}
    >
      {showNumber ? value : null}
    </span>
  );
}

export function Heatmap({
  days,
  weeks = 53,
  label,
  showCounts = true,
  layout = "continuous",
  calendarYear,
  endDate,
}: {
  days: HeatmapDay[];
  weeks?: number;
  label: string;
  showCounts?: boolean;
  layout?: "continuous" | "monthly";
  calendarYear?: number;
  endDate?: string;
}) {
  const instanceId = useId();
  const tooltipId = `${instanceId}-tip`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const ignoreScrollRef = useRef(false);
  const [activeTip, setActiveTip] = useState<ActiveTooltip | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const cellDomId = (date: string) => `${instanceId}-day-${date}`;

  const showForCell = (cell: HTMLElement, sticky: boolean) => {
    const wrapper = wrapperRef.current;
    const date = cell.dataset.heatmapDate;
    const text = cell.dataset.heatmapDesc;
    if (!wrapper || !date || !text) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    const anchorX = cellRect.left - wrapperRect.left + cellRect.width / 2;
    const anchorY = cellRect.top - wrapperRect.top - TOOLTIP_OFFSET_Y;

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

  const CELL_SIZE = 16;
  const CELL_GAP = 2;
  const MONTH_GAP = 3;
  const MONTH_PAD_X = 4;

  const { weekCount, monthGroups, continuousCells, datedCells, months } =
    useMemo(() => {
      const normalizedWeeks = Number.isFinite(weeks)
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
        endDate ??
          (calendarYear
            ? `${calendarYear}-12-31`
            : latest ?? new Date().toISOString().slice(0, 10)),
      );
      const lastWeekSunday = addUtcDays(end, -end.getUTCDay());
      const gridStart = addUtcDays(lastWeekSunday, -(normalizedWeeks - 1) * 7);
      const endKey = formatUtc(end);

      const nonZero = [...valuesByDate.values()]
        .filter((value) => value > 0)
        .sort((a, b) => a - b);
      const q1 = quartile(nonZero, 0.25);
      const q2 = quartile(nonZero, 0.5);
      const q3 = quartile(nonZero, 0.75);

      const computedMonthGroups =
        layout === "monthly"
          ? Array.from({ length: 12 }, (_, offset) => {
              const endYear = calendarYear ?? end.getUTCFullYear();
              const endMonth = calendarYear ? offset : end.getUTCMonth();
              const monthStart = new Date(
                Date.UTC(endYear, calendarYear ? endMonth : endMonth - (11 - offset), 1),
              );
              const year = monthStart.getUTCFullYear();
              const month = monthStart.getUTCMonth();
              const firstWeekday = monthStart.getUTCDay();
              const daysInMonth = new Date(
                Date.UTC(year, month + 1, 0),
              ).getUTCDate();
              const monthWeeks = Math.ceil((firstWeekday + daysInMonth) / 7);
              const gridWidth =
                monthWeeks * CELL_SIZE +
                Math.max(0, monthWeeks - 1) * CELL_GAP;
              const monthWidth = gridWidth + MONTH_PAD_X * 2;
              const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

              const monthCells = Array.from(
                { length: daysInMonth },
                (_, dayIndex) => {
                  const date = formatUtc(
                    new Date(Date.UTC(year, month, dayIndex + 1)),
                  );
                  const afterEnd = date > endKey;
                  const value = afterEnd ? 0 : (valuesByDate.get(date) ?? 0);
                  const level = afterEnd
                    ? null
                    : levelForValue(value, q1, q2, q3);
                  const description = afterEnd
                    ? ""
                    : cellDescription(date, value);
                  return { date, value, level, description };
                },
              );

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
            })
          : [];

      const computedContinuousCells =
        layout === "continuous"
          ? Array.from({ length: normalizedWeeks * 7 }, (_, index) => {
              const date = formatUtc(addUtcDays(gridStart, index));
              const afterEnd = date > endKey;
              const value = afterEnd ? 0 : (valuesByDate.get(date) ?? 0);
              const level = afterEnd ? null : levelForValue(value, q1, q2, q3);
              const description = afterEnd ? "" : cellDescription(date, value);
              return {
                date,
                value,
                level,
                description,
                column: Math.floor(index / 7),
              };
            })
          : [];

      const computedDatedCells =
        layout === "monthly"
          ? computedMonthGroups.flatMap((group) =>
              group.cells
                .filter((cell) => cell.level !== null)
                .map((cell) => ({
                  date: cell.date,
                  description: cell.description,
                })),
            )
          : computedContinuousCells
              .filter((cell) => cell.level !== null)
              .map((cell) => ({
                date: cell.date,
                description: cell.description,
              }));

      const computedMonths: { label: string; column: number }[] = [];
      if (layout === "continuous") {
        for (const [index, cell] of computedContinuousCells.entries()) {
          if (cell.level === null) continue;
          const dayOfMonth = cell.date.slice(8, 10);
          if (index === 0 || dayOfMonth === "01") {
            const column = cell.column;
            if (
              computedMonths.length > 0 &&
              column - computedMonths[computedMonths.length - 1].column < 2
            ) {
              continue;
            }
            computedMonths.push({
              label: MONTH_LABEL.format(toUtcDate(cell.date)),
              column,
            });
          }
        }
      }

      return {
        weekCount: normalizedWeeks,
        monthGroups: computedMonthGroups,
        continuousCells: computedContinuousCells,
        datedCells: computedDatedCells,
        months: computedMonths,
      };
    }, [calendarYear, days, endDate, layout, weeks]);

  const safeActiveIndex =
    activeIndex !== null && activeIndex >= 0 && activeIndex < datedCells.length
      ? activeIndex
      : null;
  const activeDate =
    safeActiveIndex !== null ? datedCells[safeActiveIndex].date : null;
  const activeDescendantId =
    isFocused && activeDate ? cellDomId(activeDate) : undefined;

  const activateDayAtIndex = (index: number, shouldScroll: boolean) => {
    if (datedCells.length === 0) return;
    const clampedIndex = Math.max(0, Math.min(datedCells.length - 1, index));
    const entry = datedCells[clampedIndex];
    setActiveIndex(clampedIndex);
    setLiveAnnouncement(entry.description);

    const cellEl = listboxRef.current?.querySelector<HTMLElement>(
      `[data-heatmap-date="${entry.date}"]`,
    );
    if (!cellEl) return;
    if (shouldScroll) {
      ignoreScrollRef.current = true;
      cellEl.scrollIntoView({ block: "nearest", inline: "nearest" });
      showForCell(cellEl, false);
      window.requestAnimationFrame(() => {
        ignoreScrollRef.current = false;
        showForCell(cellEl, false);
      });
      return;
    }
    showForCell(cellEl, false);
  };

  const findCellElement = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    return target.closest<HTMLElement>("[data-heatmap-desc]");
  };

  const handlePointerOver = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const cell = findCellElement(event.target);
    if (!cell) return;
    showForCell(cell, false);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    setActiveTip((current) => (current?.sticky ? current : null));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const cell = findCellElement(event.target);
    if (event.pointerType === "touch") {
      if (!cell) {
        setActiveTip(null);
        return;
      }
      const date = cell.dataset.heatmapDate;
      const desc = cell.dataset.heatmapDesc;
      if (date) {
        const idx = datedCells.findIndex((item) => item.date === date);
        if (idx >= 0) setActiveIndex(idx);
      }
      if (desc) setLiveAnnouncement(desc);
      showForCell(cell, true);
      return;
    }

    if (cell?.dataset.heatmapDate) {
      const idx = datedCells.findIndex(
        (item) => item.date === cell.dataset.heatmapDate,
      );
      if (idx >= 0) setActiveIndex(idx);
    }
  };

  const handleListboxFocus = () => {
    setIsFocused(true);
    if (datedCells.length === 0) return;
    const targetIndex =
      safeActiveIndex !== null ? safeActiveIndex : datedCells.length - 1;
    activateDayAtIndex(targetIndex, true);
  };

  const handleListboxBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    setIsFocused(false);
    setActiveTip((current) => (current?.sticky ? current : null));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (datedCells.length === 0) return;

    if (event.key === "Escape") {
      if (activeTip) {
        setActiveTip(null);
      }
      return;
    }

    const current =
      safeActiveIndex !== null ? safeActiveIndex : datedCells.length - 1;
    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowDown":
        nextIndex = Math.min(datedCells.length - 1, current + 1);
        break;
      case "ArrowUp":
        nextIndex = Math.max(0, current - 1);
        break;
      case "ArrowRight":
        nextIndex = Math.min(datedCells.length - 1, current + 7);
        break;
      case "ArrowLeft":
        nextIndex = Math.max(0, current - 7);
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = datedCells.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    activateDayAtIndex(nextIndex, true);
  };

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

  const liveRegion = (
    <span className="sr-only" aria-live="polite" aria-atomic="true">
      {liveAnnouncement}
    </span>
  );

  if (layout === "monthly") {
    return (
      <div
        ref={wrapperRef}
        className="relative flex w-full min-w-0 flex-col gap-2"
        onPointerOver={handlePointerOver}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
      >
        {tooltipNode}
        {liveRegion}
        <div
          ref={listboxRef}
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-orientation="horizontal"
          aria-activedescendant={activeDescendantId}
          className="min-w-0 overflow-x-auto rounded-sm pb-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onFocus={handleListboxFocus}
          onBlur={handleListboxBlur}
          onKeyDown={handleKeyDown}
          onScroll={() => {
            if (ignoreScrollRef.current) return;
            setActiveTip(null);
          }}
        >
          <div
            role="none"
            className="inline-flex items-start"
            style={{ columnGap: `${MONTH_GAP}px` }}
          >
            {monthGroups.map((group) => (
              <div
                key={group.key}
                role="group"
                aria-label={group.label}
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
                  role="none"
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
                        cellId={cellDomId(cell.date)}
                        date={cell.date}
                        value={cell.value}
                        description={cell.description}
                        level={cell.level}
                        showCounts={showCounts}
                        gridColumnStart={Math.floor(slot / 7) + 1}
                        gridRowStart={(slot % 7) + 1}
                        isActive={activeTip?.date === cell.date}
                        isKeyboardCurrent={isFocused && activeDate === cell.date}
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

  return (
    <div
      ref={wrapperRef}
      className="relative flex w-full min-w-0 flex-col gap-2"
      onPointerOver={handlePointerOver}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
    >
      {tooltipNode}
      {liveRegion}
      <div
        ref={listboxRef}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-activedescendant={activeDescendantId}
        className="min-w-0 overflow-x-auto rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onFocus={handleListboxFocus}
        onBlur={handleListboxBlur}
        onKeyDown={handleKeyDown}
        onScroll={() => {
          if (ignoreScrollRef.current) return;
          setActiveTip(null);
        }}
      >
        <div
          role="none"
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
            role="none"
            className="col-span-full grid grid-flow-col grid-rows-7 gap-[2px]"
            style={{
              gridTemplateColumns: `repeat(${weekCount}, 16px)`,
            }}
          >
            {continuousCells.map((cell) => (
              <HeatmapCell
                key={cell.date}
                cellId={cellDomId(cell.date)}
                date={cell.date}
                value={cell.value}
                description={cell.description}
                level={cell.level}
                showCounts={showCounts}
                isActive={activeTip?.date === cell.date}
                isKeyboardCurrent={isFocused && activeDate === cell.date}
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
