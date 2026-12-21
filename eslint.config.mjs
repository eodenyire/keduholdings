import nextConfig from "eslint-config-next";
import { globalIgnores } from "eslint/config";

const eslintConfig = [
  ...nextConfig,
  globalIgnores([
    "node_modules/**",
    ".next/**",
    ".next-e2e/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
];

export default eslintConfig;
