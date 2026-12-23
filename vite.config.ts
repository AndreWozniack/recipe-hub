import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

const API_URL = "https://receitas-api.wozniack.com";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    __API_ENDPOINT__: JSON.stringify(
      process.env.VITE_API_ENDPOINT || `${API_URL}/parseRecipe`,
    ),
    __COOK_MODE_API_ENDPOINT__: JSON.stringify(
      process.env.VITE_COOK_MODE_API_ENDPOINT || `${API_URL}/generateCookMode`,
    ),
  },
  server: {
    host: true,
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 8080,
    strictPort: true,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(
    Boolean,
  ),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
