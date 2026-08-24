import { defineConfig } from "vitest/config";
import path             from "path";

export default defineConfig({
  test: {
    globals:     true,
    environment: "node",
    include:     ["tests/unit/**/*.test.ts"],
    coverage: {
      provider:   "v8",
      reporter:   ["text", "json", "html"],
      include:    ["scraper-service/src/**", "lib/**"],
      exclude:    ["**/node_modules/**", "**/*.d.ts"],
      thresholds: { lines: 80, functions: 80, branches: 75 },
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
});
