import { createInertiaApp, type ResolvedComponent } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { TooltipProvider } from '@/components/ui/tooltip';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import PublicLayout from '@/layouts/public-layout';
import { attachAdminLayout, layoutArea } from '@/lib/layout-area';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// The server bundle is never downloaded, so it imports every layout directly.
const layouts = {
    none: null,
    public: PublicLayout,
    auth: AuthLayout,
    admin: AdminLayout,
    app: AppLayout,
};

createServer((page) =>
    createInertiaApp({
        page,
        title: (title) =>
            title
                ? title.includes(' | ')
                    ? title
                    : `${title} | ${appName}`
                : appName,
        render: renderToString,
        layout: (name) =>
            layoutArea(name) === 'admin' ? null : layouts[layoutArea(name)],
        resolve: async (name) => {
            const page = await resolvePageComponent<ResolvedComponent>(
                `./pages/${name}.tsx`,
                import.meta.glob<ResolvedComponent>(
                    [
                        './pages/**/*.tsx',
                        '!./pages/**/__tests__/**',
                        '!./pages/**/*.test.tsx',
                    ],
                    { import: 'default' },
                ),
            );

            return attachAdminLayout(name, page, AdminLayout);
        },
        setup: ({ App, props }) => (
            <TooltipProvider delayDuration={0}>
                <StrictMode>
                    <App {...props} />
                </StrictMode>
            </TooltipProvider>
        ),
    }),
);
