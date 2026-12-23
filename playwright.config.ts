import { defineConfig, devices } from '@playwright/test';
import { e2eBaseURL, e2ePort, serverEnv } from './tests/e2e/support/server-env';

const serve = `php artisan serve --host=127.0.0.1 --port=${e2ePort}`;

// A normal run builds, resets and reseeds the disposable database, then serves.
// With E2E_REUSE_SERVER the database is never touched: that mode only serves
// (or reuses a server that is already running), so a slow health check can
// never wipe data underneath a running session.
const steps = process.env.E2E_REUSE_SERVER
    ? [serve]
    : [
          process.env.SKIP_E2E_BUILD ? null : 'npm run build',
          'php artisan migrate:fresh --force',
          'php artisan db:seed --class="Database\\Seeders\\E2eSeeder" --force',
          serve,
      ].filter(Boolean);

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    workers: 1,
    retries: 1,
    reporter: 'list',
    use: {
        baseURL: e2eBaseURL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'setup', testMatch: /auth\.setup\.ts/ },
        {
            name: 'chromium',
            testIgnore: /auth\.setup\.ts/,
            dependencies: ['setup'],
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: {
        command: steps.join(' && '),
        env: serverEnv,
        url: e2eBaseURL,
        // Set E2E_REUSE_SERVER=1 to iterate against an already running,
        // already seeded server (the database is then not reset).
        reuseExistingServer: !!process.env.E2E_REUSE_SERVER,
        // PHP's built-in server forks workers; make sure they are stopped at the end.
        gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
        timeout: 600_000,
    },
});
