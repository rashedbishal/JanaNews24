import { defineConfig, devices } from '@playwright/test';

const e2eDatabase = process.env.E2E_DB_DATABASE ?? 'jananews_e2e';

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    retries: 0,
    reporter: 'list',
    use: {
        baseURL: 'http://127.0.0.1:8765',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: {
        command:
            `APP_ENV=local APP_DEBUG=false DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=${e2eDatabase} SESSION_DRIVER=array CACHE_STORE=array QUEUE_CONNECTION=sync php artisan migrate:fresh --force && APP_ENV=local APP_DEBUG=false DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=${e2eDatabase} SESSION_DRIVER=array CACHE_STORE=array QUEUE_CONNECTION=sync php artisan db:seed --class=Database\\\\Seeders\\\\E2eSeeder --force && APP_ENV=local APP_DEBUG=false DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=${e2eDatabase} SESSION_DRIVER=array CACHE_STORE=array QUEUE_CONNECTION=sync php artisan serve --host=127.0.0.1 --port=8765`,
        url: 'http://127.0.0.1:8765',
        reuseExistingServer: false,
        timeout: 180_000,
    },
});
