import { createInertiaApp, type ResolvedComponent } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createServer((page) =>
    createInertiaApp({
        page,
        title: (title) => (title ? `${title} - ${appName}` : appName),
        layout: (name) => {
            switch (true) {
                case name === 'public/home':
                    return null;
                case name.startsWith('admin/auth/'):
                    return AuthLayout;
                case name.startsWith('admin/'):
                    return AdminLayout;
                default:
                    return AppLayout;
            }
        },
        resolve: (name) =>
            resolvePageComponent<ResolvedComponent>(
                `./pages/${name}.tsx`,
                import.meta.glob<ResolvedComponent>('./pages/**/*.tsx', {
                    import: 'default',
                }),
            ),
        setup: ({ App, props }) => <App {...props} />,
    }),
);
