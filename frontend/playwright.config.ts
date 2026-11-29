// Pruebas E2E (la punta de la piramide): la app compilada de verdad, en un
// Chromium de verdad. La API se simula dentro de cada prueba, asi que no hace
// falta el backend ni la base de datos y tambien corre en el CI.
//
// Los archivos son *.e2e.ts para que Vitest no los tome como suyos.

import { defineConfig, devices } from '@playwright/test'

const PUERTO = 4173
const EN_CI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  forbidOnly: EN_CI, // un test.only olvidado no puede pasar el CI
  retries: EN_CI ? 1 : 0,
  reporter: EN_CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    trace: 'retain-on-failure', // si falla, guarda el paso a paso para revisarlo
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  // Compila y sirve el frontend igual que en produccion.
  webServer: {
    command: `pnpm run build && pnpm run preview --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: !EN_CI,
    timeout: 120_000,
  },
})
