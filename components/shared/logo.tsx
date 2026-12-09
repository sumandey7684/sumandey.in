import type { SVGProps } from "react";
import { cn } from "@/lib/utils";
import styles from "./logo.module.css";

export interface LogoProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

// The same ordered 4 by 4 Bayer pattern and blue palette as the footer Earth.
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PALETTE = ["deep", "ocean", "light", "cloud"] as const;

// Crisp 16x16 S silhouette sampled onto the 40x40 dither grid.
const S_GLYPH = [
  "................",
  "....########....",
  "...##########...",
  "..###......###..",
  "..###...........",
  "..####..........",
  "...########.....",
  ".....########...",
  "..........####..",
  "...........###..",
  "...........###..",
  "..###......###..",
  "...##########...",
  "....########....",
  "................",
  "................",
];

function insideMark(x: number, y: number) {
  const gx = Math.floor(((x - 4) / 32) * 16);
  const gy = Math.floor(((y - 4) / 32) * 16);
  if (gx < 0 || gx >= 16 || gy < 0 || gy >= 16) return false;
  return S_GLYPH[gy][gx] === "#";
}

const pixelPaths = PALETTE.map(() => "");

for (let y = 0; y < 40; y++) {
  let runShade = -1;
  let runStart = 0;
  let runLen = 0;

  const flush = () => {
    if (runShade >= 0 && runLen > 0) {
      pixelPaths[runShade] += `M${runStart} ${y}h${runLen}v1h-${runLen}z`;
    }
    runShade = -1;
    runLen = 0;
  };

  for (let x = 0; x < 40; x++) {
    const front = insideMark(x + 0.5, y + 0.5);
    const side = insideMark(x - 1.5, y - 1.5);
    if (!front && !side) {
      flush();
      continue;
    }

    const threshold = (DITHER[(y % 4) * 4 + x % 4] + 0.5) / 16;
    const light = 1 - (x / 40 * 0.65 + y / 40 * 0.35);
    if (front && threshold > 0.84 + light * 0.14) {
      flush();
      continue;
    }

    const shade = front
      ? Math.min(3, Math.floor(0.45 + light * 2.5 + threshold))
      : threshold > 0.8 ? 1 : 0;

    if (shade === runShade) {
      runLen++;
    } else {
      flush();
      runShade = shade;
      runStart = x;
      runLen = 1;
    }
  }
  flush();
}

export function Logo({ size = 20, className, ...props }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", styles.logo, className)}
      {...props}
    >
      {PALETTE.map((shade, index) => (
        <path key={shade} d={pixelPaths[index]} fill={`rgb(var(--footer-earth-${shade}))`} />
      ))}
    </svg>
  );
}

export default Logo;
