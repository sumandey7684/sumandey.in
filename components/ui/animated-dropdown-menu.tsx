"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type AnimatedDropdownOption<T extends string | number> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

type AnimatedDropdownMenuProps<T extends string | number> = {
  value: T;
  options: readonly AnimatedDropdownOption<T>[];
  onChange: (value: T) => void;
  "aria-label": string;
  className?: string;
};

const menuVariants = {
  hidden: { opacity: 0, y: -6, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const, staggerChildren: 0.035 },
  },
  exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } },
};

const optionVariants = {
  hidden: { opacity: 0, x: -5 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.14 } },
};

export function AnimatedDropdownMenu<T extends string | number>({
  value,
  options,
  onChange,
  "aria-label": ariaLabel,
  className,
}: AnimatedDropdownMenuProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown, { passive: true });
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const focusOption = (index: number) => {
    optionRefs.current[index]?.focus();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    setOpen(true);
    requestAnimationFrame(() => focusOption(event.key === "ArrowUp" ? options.length - 1 : selectedIndex));
  };

  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      focusOption((index + direction + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onChange(options[index].value);
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  const selected = options[selectedIndex];

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border/80 bg-secondary/75 px-2.5 text-[10px] font-medium text-muted-foreground shadow-sm backdrop-blur-md transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span>{selected?.label}</span>
        <ChevronDown className={cn("size-3 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            aria-label={ariaLabel}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={menuVariants}
            className="absolute right-0 top-[calc(100%+0.4rem)] z-50 min-w-24 overflow-hidden rounded-xl border border-border/70 bg-background/75 p-1.5 text-foreground shadow-xl shadow-black/15 backdrop-blur-xl"
          >
            {options.map((option, index) => (
              <motion.button
                key={String(option.value)}
                ref={(element) => { optionRefs.current[index] = element; }}
                type="button"
                role="menuitemradio"
                aria-checked={option.value === value}
                tabIndex={index === selectedIndex ? 0 : -1}
                variants={optionVariants}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
                className={cn(
                  "flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-left text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground",
                  option.value === value && "bg-foreground/10 text-foreground",
                )}
              >
                <span className="flex items-center gap-1.5">
                  {option.icon}
                  {option.label}
                </span>
                {option.value === value ? <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> : null}
              </motion.button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
