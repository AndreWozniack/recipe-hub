import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  define: {
    __API_ENDPOINT__: JSON.stringify("http://test.local/parseRecipe"),
    __COOK_MODE_API_ENDPOINT__: JSON.stringify("http://test.local/generateCookMode"),
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "api/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
