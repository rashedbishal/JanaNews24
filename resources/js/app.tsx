import { useEffect, useState } from 'react';
import {
    createInertiaApp,
    router,
    type ResolvedComponent,
} from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import PublicLayout from '@/layouts/public-layout';
import {
    attachAdminLayout,
    layoutArea,
    syncDocumentThemeScope,
    type LayoutArea,
} from '@/lib/layout-area';
import { installHttpErrorMessages } from '@/lib/http-error-messages';
import { installPopstateInterceptor } from '@/lib/popstate-interceptor';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// Readers never need the staff layouts or the CMS translations they import, so
// each one is fetched with the first page that uses it.
const staffLayoutLoaders = {
    auth: () => import('@/layouts/auth-layout'),
    admin: () => import('@/layouts/admin-layout'),
    app: () => import('@/layouts/app-layout'),
};
type StaffArea = keyof typeof staffLayoutLoaders;
type StaffLayout = Awaited<
    ReturnType<(typeof staffLayoutLoaders)[StaffArea]>
>['default'];
const staffLayouts: Partial<Record<StaffArea, StaffLayout>> = {};

function isStaffArea(area: LayoutArea): area is StaffArea {
    return area in staffLayoutLoaders;
}

async function loadStaffLayout(
    area: LayoutArea,
): Promise<StaffLayout | undefined> {
    if (!isStaffArea(area)) {
        return undefined;
    }

    return (await staffLayoutLoaders[area]()).default;
}

function ClientOnlyToaster() {
    const [mounted, setMounted] = useState(false);
    useFocusFirstError();

    useEffect(() => {
        setMounted(true);
    }, []);

    return mounted ? <Toaster /> : null;
}

type InertiaBootWindow = Window & {
    __jananewsInertiaBooted?: boolean;
};

const inertiaBootWindow = window as InertiaBootWindow;

if (!inertiaBootWindow.__jananewsInertiaBooted) {
    inertiaBootWindow.__jananewsInertiaBooted = true;

    // Before the router subscribes, so unsaved-change guards can hold back Back.
    installPopstateInterceptor();
    installHttpErrorMessages();
    router.on('navigate', (event) => {
        syncDocumentThemeScope(
            event.detail.page.component,
            document.documentElement.classList,
        );
    });

    void createInertiaApp({
        title: (title) =>
            title
                ? title.includes(' | ')
                    ? title
                    : `${title} | ${appName}`
                : appName,
        // Inertia waits for this before it asks `layout` for the page's layout.
        resolve: async (name) => {
            const area = layoutArea(name);
            const [page, layout] = await Promise.all([
                resolvePageComponent<ResolvedComponent>(
                    `./pages/${name}.tsx`,
                    import.meta.glob<ResolvedComponent>(
                        [
                            './pages/**/*.tsx',
                            '!./pages/**/__tests__/**',
                            '!./pages/**/*.test.tsx',
                        ],
                        { import: 'default' },
                    ),
                ),
                loadStaffLayout(area),
            ]);

            if (layout && isStaffArea(area)) {
                staffLayouts[area] = layout;
            }

            return layout ? attachAdminLayout(name, page, layout) : page;
        },
        layout: (name) => {
            const area = layoutArea(name);

            if (area === 'none' || area === 'admin') {
                return null;
            }

            return isStaffArea(area) ? staffLayouts[area] : PublicLayout;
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

    initializeTheme();
}
