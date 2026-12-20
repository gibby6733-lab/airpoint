import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  test: { include: ["tests/integration/**/*.int.ts"], testTimeout: 30_000, fileParallelism: false },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
});
