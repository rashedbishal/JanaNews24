import { useEffect, useState } from 'react';
import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import PublicLayout from '@/layouts/public-layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

function ClientOnlyToaster() {
    const [mounted, setMounted] = useState(false);
    useFocusFirstError();

    useEffect(() => {
        setMounted(true);
    }, []);

    return mounted ? <Toaster /> : null;
}

void createInertiaApp({
    title: (title) =>
        title
            ? title.includes(' | ')
                ? title
                : `${title} | ${appName}`
            : appName,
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
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <ClientOnlyToaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
