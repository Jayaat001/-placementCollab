import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true, // describe/it/expect available in CommonJS test files
    include: ["tests/**/*.test.js"],
    globalSetup: ["./tests/globalSetup.mjs"],
    setupFiles: ["./tests/setup.mjs"],
    fileParallelism: false, // tests share one in-memory DB
    testTimeout: 20000,
    hookTimeout: 60000,
    coverage: {
      include: ["src/**/*.js"],
      exclude: ["src/seeders/**"],
    },
  },
});
