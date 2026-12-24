import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Environment of the disposable e2e application. Connection details come from
 * `.env` (host, port, user, password); only the database name differs. The
 * name must end in `_e2e`, and the frontend developer database is explicitly
 * refused, because the web server runs `migrate:fresh`.
 */
/**
 * Reads only the connection keys from `.env`. The file is deliberately not
 * loaded into `process.env`: Node does not expand `${APP_NAME}` references, and
 * a literal `VITE_APP_NAME="${APP_NAME}"` would leak into the Vite build.
 */
function readEnvFile(keys: string[]): Record<string, string> {
    if (!existsSync('.env')) {
        return {};
    }

    const values: Record<string, string> = {};

    for (const line of readFileSync('.env', 'utf8').split('\n')) {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);

        if (match && keys.includes(match[1])) {
            values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
        }
    }

    return values;
}

const dotenv = readEnvFile([
    'DB_HOST',
    'DB_PORT',
    'DB_USERNAME',
    'DB_PASSWORD',
    'E2E_DB_DATABASE',
    'E2E_DB_HOST',
    'E2E_DB_PORT',
    'E2E_DB_USERNAME',
    'E2E_DB_PASSWORD',
]);

export const e2eDatabase =
    process.env.E2E_DB_DATABASE ??
    dotenv.E2E_DB_DATABASE ??
    'jananews_e2e';

if (!/_e2e(?:_[a-z0-9]+)*$/i.test(e2eDatabase)) {
    throw new Error(
        `Refusing to run: E2E_DB_DATABASE "${e2eDatabase}" must contain a dedicated "_e2e" database name (optionally with a suffix) because the suite runs migrate:fresh.`,
    );
}

export const e2ePort = 8765;
export const e2eBaseURL = `http://127.0.0.1:${e2ePort}`;

export const serverEnv: Record<string, string> = {
    ...(process.env as Record<string, string>),
    APP_ENV: 'local',
    APP_DEBUG: 'false',
    APP_URL: e2eBaseURL,
    DB_CONNECTION: 'mysql',
    DB_HOST:
        process.env.E2E_DB_HOST ??
        dotenv.E2E_DB_HOST ??
        dotenv.DB_HOST ??
        '127.0.0.1',
    DB_PORT:
        process.env.E2E_DB_PORT ??
        dotenv.E2E_DB_PORT ??
        dotenv.DB_PORT ??
        '3306',
    DB_DATABASE: e2eDatabase,
    DB_USERNAME:
        process.env.E2E_DB_USERNAME ??
        dotenv.E2E_DB_USERNAME ??
        dotenv.DB_USERNAME ??
        '',
    DB_PASSWORD:
        process.env.E2E_DB_PASSWORD ??
        dotenv.E2E_DB_PASSWORD ??
        dotenv.DB_PASSWORD ??
        '',
    // Sessions and cache live inside the disposable database so nothing leaks
    // into (or from) the developer's own app on this machine.
    SESSION_DRIVER: 'database',
    CACHE_STORE: 'database',
    QUEUE_CONNECTION: 'sync',
    MAIL_MAILER: 'log',
    E2E_IGNORE_VITE_HOT: '1',
    MEDIA_STORAGE_PATH:
        process.env.MEDIA_STORAGE_PATH ??
        resolve(process.cwd(), 'storage/app/media-e2e'),
    VITE_HOT_FILE:
        process.env.VITE_HOT_FILE ??
        resolve(process.cwd(), 'storage/framework/testing/e2e-vite-hot'),
    // PHP's built-in server is single-threaded by default; a slow request would
    // stall every other one and make health checks flaky.
    PHP_CLI_SERVER_WORKERS: '4',
};
