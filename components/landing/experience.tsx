import Image from "next/image";
import type { ComponentType } from "react";
import { experience } from "@/config/experience";
import { cn } from "@/lib/utils";
import {
  SiClaude,
  SiFfmpeg,
  SiGooglegemini,
  SiLangchain,
  SiPython,
} from "react-icons/si";

type IconProps = { size: string };

function adapt(
  Icon: ComponentType<{
    size?: string | number;
    className?: string;
    "aria-hidden"?: boolean | "true" | "false";
    focusable?: boolean | "true" | "false" | "auto";
  }>,
): ComponentType<IconProps> {
  return function AdaptedIcon({ size }: IconProps) {
    return <Icon size={size} aria-hidden="true" focusable="false" />;
  };
}

function LetterBadge({ letters }: { letters: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-[18px] shrink-0 items-center justify-center rounded-sm bg-muted font-mono text-[9px] font-medium leading-none text-muted-foreground"
    >
      {letters}
    </span>
  );
}

const stackIconMap: Record<string, ComponentType<IconProps>> = {
  Python: adapt(SiPython),
  LangChain: adapt(SiLangchain),
  Gemini: adapt(SiGooglegemini),
  "Claude Desktop": adapt(SiClaude),
  FFmpeg: adapt(SiFfmpeg),
};

const stackBadgeMap: Record<string, string> = {
  LangGraph: "LG",
  FAISS: "FA",
  "MCP SDK": "MC",
  "Edge TTS": "ET",
};

const chipClasses =
  "no-js-visible inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1 text-sm text-muted-foreground";

function StackChip({ label }: { label: string }) {
  const Icon = stackIconMap[label];
  const badge = stackBadgeMap[label];

  return (
    <div className={chipClasses}>
      {Icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0">
          <Icon size="18" />
        </span>
      ) : null}
      {!Icon && badge ? <LetterBadge letters={badge} /> : null}
      <span className="font-medium">{label}</span>
    </div>
  );
}

export function Experience() {
  if (!experience.length) {
    return null;
  }

  return (
    <section
      aria-labelledby="experience-heading"
      className="border-t border-dashed pt-6"
    >
      <h2 id="experience-heading" className="section-heading">
        Experience
      </h2>
      <div className="flex flex-col gap-6 px-6 py-4">
        {experience.map((item) => (
          <article
            key={`${item.company}-${item.role}`}
            className="flex flex-col gap-4"
          >
            <div className="flex items-start gap-3">
              <Image
                src={item.logo}
                alt={`${item.company} logo`}
                width={40}
                height={40}
                className="size-10 shrink-0 rounded-md object-contain"
              />
              <div className="min-w-0 flex-1">
                <a
                  href={item.companyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-foreground underline decoration-dashed underline-offset-4 transition-colors hover:text-primary"
                >
                  {item.company}
                </a>
                <p className="mt-0.5 text-sm text-foreground">{item.role}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground">
                  <span>{item.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.location}</span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-md border border-dashed px-1.5 py-0.5 text-[10px] tracking-wide text-muted-foreground",
                    )}
                  >
                    {item.workType}
                  </span>
                </p>
              </div>
            </div>

            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {item.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2">
              {item.stack.map((label) => (
                <StackChip key={label} label={label} />
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
