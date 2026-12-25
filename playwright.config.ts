import { defineConfig } from "@playwright/test";

const port = 3100;
process.env.DATABASE_PATH = "data/e2e.db";

export default defineConfig({
  testDir: "e2e",
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npm run db:migrate && npm run build && npm run start -- --port ${port}`,
    url: `http://localhost:${port}`,
    timeout: 180_000,
  },
});
