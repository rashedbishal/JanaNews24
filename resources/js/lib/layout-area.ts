export type LayoutArea = 'none' | 'public' | 'auth' | 'admin' | 'app';

type PageWithLayout = {
    layout?: unknown;
};

/** Which layout a page uses. Shared by the client and SSR entries. */
export function layoutArea(page: string): LayoutArea {
    if (page.startsWith('public/errors/')) {
        return 'none';
    }

    if (page.startsWith('public/') || page.startsWith('reader/')) {
        return 'public';
    }

    if (page.startsWith('admin/auth/')) {
        return 'auth';
    }

    return page.startsWith('admin/') ? 'admin' : 'app';
}

/** Keep root-template theme scopes in sync during Inertia navigation. */
export function syncDocumentThemeScope(
    page: string,
    classList: Pick<DOMTokenList, 'toggle'>,
): void {
    classList.toggle('admin-theme', layoutArea(page) === 'admin');
    classList.toggle(
        'public-site',
        page.startsWith('public/') || page.startsWith('reader/'),
    );
}

/** Attach the admin shell to the resolved page instead of relying on a mutable layout cache. */
export function attachAdminLayout<T extends PageWithLayout>(
    pageName: string,
    page: T,
    adminLayout: unknown,
): T {
    if (layoutArea(pageName) === 'admin') {
        page.layout = adminLayout;
    }

    return page;
}
