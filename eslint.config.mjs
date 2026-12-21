import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // .claude and .impeccable hold third-party agent skills and tools, not app code.
  globalIgnores([".next/**", "node_modules/**", "next-env.d.ts", ".claude/**", ".impeccable/**"]),
]);
