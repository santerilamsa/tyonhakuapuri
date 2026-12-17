import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Testeissä ei tarvita Tailwindia eikä dev-proxya, joten tämä on erillään vite.config.ts:stä.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/testiasetukset.ts"],
    css: false,
  },
});
