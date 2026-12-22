import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["./test-mongo.ts"],
    setupFiles: ["./src/__tests__/setup.ts"],
    testTimeout: 60_000,
    hookTimeout: 150_000,
    pool: "threads",
    poolOptions: { threads: { singleThread: true } },
    // Mongoose is externalized; reuse the same module registry in the single worker.
    isolate: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/services/**", "src/controllers/**"],
      exclude: ["src/**/*.test.ts", "src/__tests__/**"],
    },
  },
});
