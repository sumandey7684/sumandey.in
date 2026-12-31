"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Message, Search } from "@/components/shared/site-icons";
import styles from "@/components/shared/site-header.module.css";
import { cn } from "@/lib/utils";

const SiteCommandPalette = dynamic(
  () =>
    import("@/components/shared/site-command-palette").then(
      (mod) => mod.SiteCommandPalette,
    ),
  { ssr: false },
);

export function BottomNav() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);

  const openPalette = () => {
    setPaletteMounted(true);
    setPaletteOpen(true);
  };

  const handlePaletteChange = (open: boolean) => {
    setPaletteOpen(open);
    if (!open) setPaletteMounted(false);
  };

  return (
    <>
      <div className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 z-50 flex items-center gap-1 rounded-full bg-background/75 p-1 shadow-sm ring-1 ring-inset ring-border backdrop-blur-sm md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          onClick={openPalette}
          className={cn(styles.utility, "cursor-pointer")}
        >
          <span className={styles.utilityFace}>
            <Search className="size-[14.4px]" />
          </span>
        </button>
        <a
          href="#socials"
          aria-label="Contact and social links"
          className={cn(styles.utility, "cursor-pointer")}
        >
          <span className={styles.utilityFace}>
            <Message className="size-[14.4px]" />
          </span>
        </a>
      </div>
      {paletteMounted ? (
        <SiteCommandPalette open={paletteOpen} onOpenChange={handlePaletteChange} />
      ) : null}
    </>
  );
}
