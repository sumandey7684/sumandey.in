"use client";

import { ArrowBigDown, ArrowBigUp } from "@/components/shared/site-icons";
import { useState, type ReactNode } from "react";

interface ExpandableGridProps {
  initialItems: ReactNode;
  extraItems?: ReactNode;
  totalCount: number;
  itemLabel: string;
}

export function ExpandableGrid({
  initialItems,
  extraItems,
  totalCount,
  itemLabel,
}: ExpandableGridProps) {
  const [showAll, setShowAll] = useState(false);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        {initialItems}
        {showAll && extraItems}
      </div>

      {extraItems && (
        <div className="flex items-center justify-center border-y py-4">
          <button
            type="button"
            onClick={() => {
              setShowAll(!showAll);
            }}
            aria-expanded={showAll}
            className="flex cursor-pointer items-center gap-2 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {showAll ? "Show less" : `View all ${totalCount} ${itemLabel}`}
            {showAll ? (
              <ArrowBigUp className="size-3.5" />
            ) : (
              <ArrowBigDown className="size-3.5" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
