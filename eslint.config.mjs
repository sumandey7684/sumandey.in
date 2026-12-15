import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // react-markdown overrides must destructure `node` away from DOM props.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { ignoreRestSiblings: true },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".workbuddy-ai/**",
    // Scratch artifacts from local registry install tests and debug dumps.
    ".tmp-registry-consumer-*/**",
    ".lint*.out",
    ".tsc*.out",
    ".page*.html",
    // Standalone demo pages and checked-in third-party runtime assets.
    "dithered-isometric-scenes/assets/demo/**",
  ]),
]);

export default eslintConfig;
