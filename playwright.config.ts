import { defineConfig, devices } from '@playwright/test';
import { USER_FILE } from './tests/auth/fisiere';

// Task Tracker: adresa publică sau copia locală (BASE_URL)
const TASK_TRACKER_URL =
  process.env.BASE_URL ?? 'https://tasktracker.qualiadept.eu';
const RULARE_LOCALA = /localhost|127\.0\.0\.1/.test(TASK_TRACKER_URL);

// Comun proiectelor care deschid Task Tracker
const TRACKER = { baseURL: TASK_TRACKER_URL, testIdAttribute: 'data-testid' };

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },

  // Copia locală v1.4 pornește doar când BASE_URL e localhost
  webServer: RULARE_LOCALA
    ? {
        command: 'npx serve task-tracker -l 3000',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
      }
    : undefined,

  projects: [
    // S15: un singur login, salvat în USER_FILE; teardown îl șterge
    {
      name: 'setup',
      testDir: './tests/auth',
      testMatch: /.*\.setup\.ts/,
      teardown: 'teardown',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },
    {
      name: 'teardown',
      testDir: './tests/auth',
      testMatch: /.*\.teardown\.ts/,
    },

    // Suita A: pagina principală nu cere login → fără setup, fără sesiune
    {
      name: 'task-tracker-chromium',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },
    {
      name: 'task-tracker-firefox',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Firefox'], ...TRACKER },
    },
    {
      name: 'task-tracker-webkit',
      testDir: './tests/task-tracker',
      use: { ...devices['Desktop Safari'], ...TRACKER },
    },

    // Exemplele capitolelor 1–5 și 7, doar în Chromium
    {
      name: 's16-exemple',
      testDir: './tests/s16',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
    },

    // Mocking peste sesiunea S15: aici login-ul chiar contează
    {
      name: 's16-sesiune',
      testDir: './tests/s16-sesiune',
      use: {
        ...devices['Desktop Chrome'],
        ...TRACKER,
        storageState: USER_FILE,
      },
      dependencies: ['setup'],
    },

    // Suita B: demo-ul oficial din documentația Playwright
    {
      name: 'demo-mocking',
      testDir: './tests/demo-mocking',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://demo.playwright.dev',
      },
    },

    // Suita C: UI Testing Playground (site public)
    {
      name: 'playground',
      testDir: './tests/playground',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://uitestingplayground.com',
      },
    },

    // Tema M16: rulează doar cu --project=tema
    {
      name: 'tema',
      testDir: './tests/tema',
      use: { ...devices['Desktop Chrome'], ...TRACKER },
      default: false,
    },
  ],
});
