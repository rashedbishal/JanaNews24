import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';
import type { Auth } from '@/types/auth';
import type { LoginBackground } from '@/types/auth';
import type { DayPeriod } from '@/types/bangla';
import type {
    AdPlacements,
    NavigationItem,
    NoticeStripItem,
    PublicSite,
    ReaderSummary,
} from '@/types/public';

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
};

export type Flash = {
    success: string | null;
    error: string | null;
    toast?: FlashToast;
};

export type PageProps<
    Props extends Record<string, unknown> = Record<string, unknown>,
> = {
    app: { name: string };
    site: { settings: Record<string, unknown> };
    navigation?: NavigationItem[];
    publicSite?: PublicSite;
    noticeStrips?: NoticeStripItem[];
    adPlacements?: AdPlacements;
    reader?: ReaderSummary | null;
    auth: Auth;
    flash: Flash;
    sidebarOpen?: boolean;
    dayPeriods?: DayPeriod[];
} & Props;

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type ArticleStatus = 'scheduled' | 'published' | 'archived';

export type CommentStatus =
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'spam'
    | 'hidden';

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
    background?: LoginBackground;
};
