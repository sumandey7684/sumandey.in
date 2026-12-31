import type { SVGProps } from "react";
import { cn } from "@/lib/utils";
import styles from "./logo.module.css";

export interface LogoProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}



export function Logo({ size = 20, className, ...props }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", styles.logo, className)}
      {...props}
    >
      <path
        d="M29 10.5H17a6 6 0 0 0 0 12h6a6 6 0 0 1 0 12H11"
        stroke="rgb(var(--footer-earth-deep))"
        strokeWidth="4.2"
        strokeLinecap="square"
        strokeLinejoin="round"
      />
      <path
        d="M24 10.5h2.5a9.5 9.5 0 0 1 0 19H24v-19Z"
        fill="none"
        stroke="rgb(var(--footer-earth-ocean))"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <rect x="28.5" y="28.5" width="3" height="3" fill="rgb(var(--footer-earth-light))" />
    </svg>
  );
}

export default Logo;
