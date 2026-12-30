import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.js"],
    // Load the library like Node.js does, instead of transforming it first.
    server: { deps: { external: [/\/index\.js$/] } },
    coverage: {
      include: ["index.js", "scripts/**/*.mjs", "site/**/*.{js,mjs}"],
      // The pull request comment is made from the two JSON reports.
      reporter: ["text", "json-summary", "json"],
      reportOnFailure: true,
      // Keep these as plain numbers, because the pull request comment reads them from this file.
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 80,
      },
    },
  },
});
