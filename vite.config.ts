import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { networkInterfaces } from 'node:os';
import { defineConfig, lazyPlugins } from 'vite-plus';

/**
 * Address other devices on the same network can use to reach this machine.
 * Set VITE_DEV_HOST to override; with no network it falls back to localhost.
 */
function lanAddress(): string {
    if (process.env.VITE_DEV_HOST) {
        return process.env.VITE_DEV_HOST;
    }

    for (const addresses of Object.values(networkInterfaces())) {
        for (const address of addresses ?? []) {
            if (address.family === 'IPv4' && !address.internal) {
                return address.address;
            }
        }
    }

    return 'localhost';
}

const devPort = 5173;

export default defineConfig({
    test: {
        exclude: ['tests/e2e/**', 'node_modules/**'],
    },
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            fonts: [
                bunny('Noto Sans Bengali', {
                    weights: [400, 500, 600, 700],
                    subsets: ['bengali', 'latin'],
                    preload: [{ weight: 400 }, { weight: 700 }],
                }),
                bunny('Noto Serif Bengali', {
                    weights: [600, 700, 800],
                    subsets: ['bengali', 'latin'],
                    preload: [{ weight: 700 }],
                }),
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
            ],
        }),
        inertia(),
        react({ compiler: true }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ]),
    server: {
        // Listen on every interface so phones and other computers on the same
        // network can load the dev assets. `origin` is what Laravel writes to
        // public/hot, so pages opened from another device fetch scripts from
        // this machine, not from their own localhost. Dev server only.
        host: true,
        port: devPort,
        origin: `http://${lanAddress()}:${devPort}`,
        cors: {
            origin: [
                /^https?:\/\/localhost(:\d+)?$/,
                /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
                /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/,
                /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/,
            ],
        },
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
        },
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            'composer.json',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
