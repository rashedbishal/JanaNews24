export type LayoutArea = 'none' | 'public' | 'auth' | 'admin' | 'app';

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
