import { createInertiaApp, type ResolvedComponent } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { renderToString } from 'react-dom/server';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import PublicLayout from '@/layouts/public-layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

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
        layout: (name) => {
            switch (true) {
                case name.startsWith('public/errors/'):
                    return null;
                case name.startsWith('public/'):
                    return PublicLayout;
                case name.startsWith('reader/'):
                    return PublicLayout;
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
