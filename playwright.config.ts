import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4198'
export default defineConfig({
  testDir: './e2e',
  workers: 2,
  fullyParallel: true,
  timeout: 90000,
  use: { baseURL },
  webServer: {
    command: 'bun run start',
    env: { HOST: '127.0.0.1', PORT: '4198' },
    url: baseURL + '/sitemap.xml',
  },
})
