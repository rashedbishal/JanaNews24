import { UnsavedChangesProvider } from '@/components/admin/unsaved-changes';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    ArrowLeft,
    TriangleAlert,
    BarChart3,
    BellRing,
    CheckCheck,
    ChevronDown,
    ClipboardList,
    FileText,
    FolderTree,
    Globe,
    Image,
    Images,
    LayoutDashboard,
    MessageSquare,
    Mail,
    Megaphone,
    Home,
    Radio,
    Settings,
    Tags,
    Users,
    Video,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import AppLogo from '@/components/app-logo';
import { AppShell } from '@/components/app-shell';
import { AdminPageErrorBoundary } from '@/components/admin/admin-page-error-boundary';
import { AdminPageTransition } from '@/components/admin/page-transition';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
import { AdminThemeToggle } from '@/components/admin/admin-theme-toggle';
import { FlashToaster } from '@/components/admin/flash-toaster';
import { MAIN_CONTENT_ID, SkipLink } from '@/components/skip-link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar';
import { useInitials } from '@/hooks/use-initials';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { useT, type TranslationKey } from '@/i18n';
import { dashboard } from '@/routes/admin';
import { index as articlesIndex } from '@/routes/admin/articles';
import { create as articleCreate } from '@/routes/admin/articles';
import { index as categoriesIndex } from '@/routes/admin/categories';
import { index as tagsIndex } from '@/routes/admin/tags';
import { index as contributorsIndex } from '@/routes/admin/contributors';
import { index as mediaIndex } from '@/routes/admin/media';
import { index as galleriesIndex } from '@/routes/admin/galleries';
import { index as externalVideosIndex } from '@/routes/admin/external-videos';
import { index as homepageIndex } from '@/routes/admin/homepage';
import { index as breakingNewsIndex } from '@/routes/admin/breaking-news';
import { index as noticeStripsIndex } from '@/routes/admin/notice-strips';
import { index as advertisingIndex } from '@/routes/admin/advertising';
import { index as commentsIndex } from '@/routes/admin/comments';
import { index as newsletterIndex } from '@/routes/admin/newsletter';
import { index as analyticsIndex } from '@/routes/admin/analytics';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import { index as adminUsersIndex } from '@/routes/admin/admin-users';
import {
    index as notificationsIndex,
    read as readNotification,
    readAll as readAllNotifications,
    summary as notificationsSummaryRoute,
} from '@/routes/admin/notifications';
import { index as personalSettingsIndex } from '@/routes/admin/personal-settings';
import { index as siteSettingsIndex } from '@/routes/admin/settings';
import { logout } from '@/routes';
import type {
    AdminPermissionName,
    Auth,
    Flash,
    NotificationSummary,
    User,
} from '@/types';
import { formatRelativeTime } from '@/lib/relative-time';
import { NotificationTypeIcon } from '@/components/admin/notification-type-icon';

type Props = {
    children: ReactNode;
};

type SharedProps = {
    app?: { name?: string };
    auth?: Auth | null;
    flash?: Flash | null;
    sidebarOpen?: boolean;
    notificationFeed?: NotificationSummary | null;
};

type ModuleItem = {
    title: TranslationKey;
    icon: LucideIcon;
    href: string;
    permissions: AdminPermissionName[];
};

function isNotificationSummary(value: unknown): value is NotificationSummary {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('unread_count' in value) ||
        typeof value.unread_count !== 'number' ||
        !('latest' in value) ||
        !Array.isArray(value.latest)
    ) {
        return false;
    }

    return value.latest.every(
        (notification) =>
            typeof notification === 'object' &&
            notification !== null &&
            'id' in notification &&
            typeof notification.id === 'string' &&
            'title' in notification &&
            typeof notification.title === 'string' &&
            'message' in notification &&
            typeof notification.message === 'string' &&
            'type' in notification &&
            typeof notification.type === 'string' &&
            'created_at' in notification &&
            typeof notification.created_at === 'string' &&
            'url' in notification &&
            (notification.url === null || typeof notification.url === 'string'),
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUser(value: unknown): value is User {
    if (!isRecord(value)) {
        return false;
    }

    return (
        typeof value.id === 'number' &&
        typeof value.name === 'string' &&
        (value.avatar === null || typeof value.avatar === 'string') &&
        (value.designation === null || typeof value.designation === 'string') &&
        (value.email === null || typeof value.email === 'string')
    );
}

function normalizeAuth(value: unknown): Auth {
    if (!isRecord(value)) {
        return { user: null, role: null, permissions: [] };
    }

    return {
        user: isUser(value.user) ? value.user : null,
        role:
            value.role === 'admin' || value.role === 'super_admin'
                ? value.role
                : null,
        permissions: Array.isArray(value.permissions)
            ? value.permissions.filter(
                  (permission): permission is string =>
                      typeof permission === 'string',
              )
            : [],
    };
}

const moduleItems: ModuleItem[] = [
    {
        title: 'nav.articles',
        icon: FileText,
        href: articlesIndex().url,
        permissions: [
            'articles.view',
            'articles.create',
            'articles.edit',
            'articles.archive',
            'articles.correct',
        ],
    },
    {
        title: 'nav.categories',
        icon: FolderTree,
        href: categoriesIndex().url,
        permissions: [
            'categories.view',
            'categories.create',
            'categories.edit',
            'categories.delete',
            'categories.reorder',
        ],
    },
    {
        title: 'nav.tags',
        icon: Tags,
        href: tagsIndex().url,
        permissions: ['tags.view', 'tags.create', 'tags.edit', 'tags.delete'],
    },
    {
        title: 'nav.media',
        icon: Image,
        href: mediaIndex().url,
        permissions: [
            'media.view',
            'media.upload',
            'media.edit',
            'media.delete',
        ],
    },
    {
        title: 'nav.galleries',
        icon: Images,
        href: galleriesIndex().url,
        permissions: [
            'galleries.view',
            'galleries.create',
            'galleries.edit',
            'galleries.delete',
            'galleries.publish',
            'galleries.archive',
            'galleries.items.add',
            'galleries.items.edit',
            'galleries.items.remove',
            'galleries.items.reorder',
        ],
    },
    {
        title: 'nav.videos',
        icon: Video,
        href: externalVideosIndex().url,
        permissions: [
            'videos.view',
            'videos.create',
            'videos.edit',
            'videos.delete',
        ],
    },
    {
        title: 'nav.contributors',
        icon: Users,
        href: contributorsIndex().url,
        permissions: [
            'contributors.view',
            'contributors.create',
            'contributors.edit',
            'contributors.delete',
        ],
    },
    {
        title: 'nav.homepage',
        icon: Home,
        href: homepageIndex().url,
        permissions: [
            'homepage.view',
            'homepage.sections.create',
            'homepage.sections.edit',
            'homepage.sections.delete',
            'homepage.sections.reorder',
            'homepage.items.add',
            'homepage.items.edit',
            'homepage.items.remove',
            'homepage.items.reorder',
        ],
    },
    {
        title: 'nav.breakingNews',
        icon: Radio,
        href: breakingNewsIndex().url,
        permissions: [
            'breaking_news.view',
            'breaking_news.create',
            'breaking_news.edit',
            'breaking_news.delete',
            'breaking_news.reorder',
        ],
    },
    {
        title: 'nav.noticeStrips',
        icon: BellRing,
        href: noticeStripsIndex().url,
        permissions: [
            'notice_strips.view',
            'notice_strips.create',
            'notice_strips.edit',
            'notice_strips.delete',
            'notice_strips.toggle',
            'notice_strips.reorder',
        ],
    },
    {
        title: 'nav.comments',
        icon: MessageSquare,
        href: commentsIndex().url,
        permissions: ['comments.view', 'comments.moderate'],
    },
    {
        title: 'nav.newsletter',
        icon: Mail,
        href: newsletterIndex().url,
        permissions: ['newsletter.view', 'newsletter.export'],
    },
    {
        title: 'nav.analytics',
        icon: BarChart3,
        href: analyticsIndex().url,
        permissions: ['analytics.view'],
    },
    {
        title: 'nav.advertising',
        icon: Megaphone,
        href: advertisingIndex().url,
        permissions: [
            'advertising.view',
            'advertising.create',
            'advertising.edit',
            'advertising.delete',
        ],
    },
];

/** Closes the phone drawer once one of its links is followed. */
function CloseDrawerOnFollow({ children }: { children: ReactNode }) {
    const { setOpenMobile } = useSidebar();

    useEffect(
        () => router.on('navigate', () => setOpenMobile(false)),
        [setOpenMobile],
    );

    return (
        <div
            className="contents"
            onClick={(event) => {
                if ((event.target as Element).closest('a')) {
                    setOpenMobile(false);
                }
            }}
        >
            {children}
        </div>
    );
}

function UserMenu({ user }: { user: User }) {
    const getInitials = useInitials();
    const { t } = useT();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    data-admin-account-trigger
                    className="gap-2 px-2"
                >
                    <Avatar className="size-8" aria-hidden="true">
                        <AvatarImage src={user.avatar ?? undefined} alt="" />
                        <AvatarFallback>
                            {getInitials(user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-40 truncate text-sm md:inline">
                        {user.name}
                    </span>
                    <span className="sr-only">
                        {t('common.profileSettings')}
                    </span>
                    <ChevronDown className="size-4" aria-hidden="true" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                sideOffset={6}
                collisionPadding={8}
                data-admin-account-menu
                className="w-56 max-w-[calc(100vw-1rem)]"
            >
                <DropdownMenuLabel>
                    <span className="block truncate">{user.name}</span>
                    {user.designation && (
                        <span className="block truncate text-xs font-normal text-muted-foreground">
                            {user.designation}
                        </span>
                    )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href={personalSettingsIndex().url}>
                        {t('common.profileSettings')}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link
                        href={logout()}
                        method="post"
                        as="button"
                        className="w-full"
                    >
                        {t('common.logout')}
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function AdminLayout({ children }: Props) {
    const pageProps = usePage<SharedProps>().props;
    const appName = pageProps.app?.name ?? 'JanaNews24';
    const auth = normalizeAuth(pageProps.auth);
    // Inertia's own flash object: the same reference on every render of one
    // response, and a new one for each response. A copy built here would change
    // on every render and make the toaster repeat the message.
    const flash = isRecord(pageProps.flash) ? pageProps.flash : null;
    const initialNotificationFeed = isNotificationSummary(
        pageProps.notificationFeed,
    )
        ? pageProps.notificationFeed
        : null;
    const [notificationFeed, setNotificationFeed] = useState(
        initialNotificationFeed,
    );
    const { currentUrl, isCurrentUrl } = useCurrentUrl();
    /** A module stays highlighted on its create, edit and show pages. */
    const isInModule = (href: string) =>
        currentUrl === href || currentUrl.startsWith(`${href}/`);
    const { t, locale, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();
    const [hasScrolled, setHasScrolled] = useState(false);
    const visibleModuleItems = moduleItems
        .filter(({ permissions }) => permissions.some(hasPermission))
        .map((item) =>
            item.title === 'nav.articles' &&
            !hasPermission('articles.view') &&
            hasPermission('articles.create')
                ? {
                      ...item,
                      title: 'nav.createArticle' as TranslationKey,
                      href: articleCreate().url,
                  }
                : item,
        );

    useEffect(() => {
        setNotificationFeed(initialNotificationFeed);
    }, [initialNotificationFeed]);

    useEffect(() => {
        return router.on('before', (event) => {
            const visit = event.detail.visit;

            if (
                visit.method.toLowerCase() !== 'get' ||
                visit.async ||
                visit.prefetch
            ) {
                return;
            }

            const currentUrl = new URL(window.location.href);
            const destination = new URL(visit.url, currentUrl);
            const isAdminContentPath = (pathname: string) =>
                (pathname === '/admin' || pathname.startsWith('/admin/')) &&
                ![
                    '/admin/login',
                    '/admin/forgot-password',
                    '/admin/reset-password',
                ].some(
                    (authPath) =>
                        pathname === authPath ||
                        pathname.startsWith(`${authPath}/`),
                );

            if (
                currentUrl.origin === destination.origin &&
                currentUrl.pathname !== destination.pathname &&
                isAdminContentPath(currentUrl.pathname) &&
                isAdminContentPath(destination.pathname)
            ) {
                visit.viewTransition = true;
            }
        });
    }, []);

    useEffect(() => {
        const updateScrollState = () => setHasScrolled(window.scrollY > 0);

        updateScrollState();
        window.addEventListener('scroll', updateScrollState, { passive: true });

        return () => window.removeEventListener('scroll', updateScrollState);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        async function refreshNotifications(): Promise<void> {
            try {
                const response = await fetch(notificationsSummaryRoute().url, {
                    credentials: 'same-origin',
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(
                        `Notification refresh failed with status ${response.status}.`,
                    );
                }

                const result: unknown = await response.json();

                if (!isNotificationSummary(result)) {
                    throw new Error(
                        'Notification refresh returned an invalid response.',
                    );
                }

                setNotificationFeed(result);
            } catch (cause) {
                if (
                    cause instanceof DOMException &&
                    cause.name === 'AbortError'
                ) {
                    return;
                }

                console.error('Unable to refresh admin notifications.', cause);
            }
        }

        const interval = window.setInterval(() => {
            void refreshNotifications();
        }, 60_000);

        return () => {
            window.clearInterval(interval);
            controller.abort();
        };
    }, []);

    function openNotification(
        notificationId: string,
        url: string | null,
    ): void {
        router.post(
            readNotification(notificationId).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (url) {
                        router.visit(url);
                    }
                },
            },
        );
    }

    const pageErrorFallback = (
        <div data-admin-error-page>
            <Card role="alert" data-admin-error-boundary>
                <CardContent data-admin-error-content>
                    <div data-admin-error-icon>
                        <TriangleAlert aria-hidden="true" />
                    </div>
                    <h2>{t('admin.pageError.title')}</h2>
                    <p data-admin-error-description>
                        {t('admin.pageError.description')}
                    </p>
                    <div data-admin-error-actions>
                        <Button asChild>
                            <Link href={dashboard()}>
                                {t('access.backToDashboard')}
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => window.history.back()}
                        >
                            <ArrowLeft aria-hidden="true" />
                            {t('access.goBack')}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.location.reload()}
                        >
                            {t('admin.pageError.reload')}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );

    return (
        <AppShell variant="sidebar">
            <SkipLink label={t('common.skipToContent')} />
            <FlashToaster flash={flash} />
            <Sidebar collapsible="icon" variant="inset">
                <CloseDrawerOnFollow>
                    <SidebarHeader>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton size="lg" asChild>
                                    <Link href={dashboard()} prefetch>
                                        <AppLogo />
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarHeader>

                    <SidebarContent>
                        <SidebarGroup>
                            <SidebarGroupLabel>
                                {t('nav.editorial')}
                            </SidebarGroupLabel>
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(dashboard())}
                                        tooltip={t('nav.dashboard')}
                                    >
                                        <Link href={dashboard()} prefetch>
                                            <LayoutDashboard />
                                            <span>{t('nav.dashboard')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                                {visibleModuleItems.map(
                                    ({ title, icon: Icon, href }) => (
                                        <SidebarMenuItem key={title}>
                                            <SidebarMenuButton
                                                asChild
                                                isActive={isInModule(href)}
                                                tooltip={t(title)}
                                            >
                                                <Link href={href} prefetch>
                                                    <Icon />
                                                    <span className="min-w-0 truncate">
                                                        {t(title)}
                                                    </span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ),
                                )}
                            </SidebarMenu>
                        </SidebarGroup>
                        <SidebarGroup>
                            <SidebarGroupLabel>
                                {t('nav.system')}
                            </SidebarGroupLabel>
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(
                                            personalSettingsIndex().url,
                                        )}
                                        tooltip={t('nav.settings')}
                                    >
                                        <Link
                                            href={personalSettingsIndex().url}
                                            prefetch
                                        >
                                            <Settings />
                                            <span>{t('nav.settings')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                                {(hasPermission('settings.view') ||
                                    hasPermission('settings.edit')) && (
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isCurrentUrl(
                                                siteSettingsIndex(),
                                            )}
                                            tooltip={t('nav.siteSettings')}
                                        >
                                            <Link
                                                href={siteSettingsIndex()}
                                                prefetch
                                            >
                                                <Globe />
                                                <span>
                                                    {t('nav.siteSettings')}
                                                </span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {auth.role === 'super_admin' && (
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isInModule(
                                                adminUsersIndex().url,
                                            )}
                                            tooltip={t('nav.adminUsers')}
                                        >
                                            <Link
                                                href={adminUsersIndex()}
                                                prefetch
                                            >
                                                <Users />
                                                <span>
                                                    {t('nav.adminUsers')}
                                                </span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {hasPermission('audit_logs.view') && (
                                    <SidebarMenuItem>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isInModule(
                                                auditLogsIndex().url,
                                            )}
                                            tooltip={t('nav.auditLogs')}
                                        >
                                            <Link
                                                href={auditLogsIndex()}
                                                prefetch
                                            >
                                                <ClipboardList />
                                                <span>
                                                    {t('nav.auditLogs')}
                                                </span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                            </SidebarMenu>
                        </SidebarGroup>
                    </SidebarContent>
                </CloseDrawerOnFollow>
            </Sidebar>

            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <header
                    data-admin-topbar
                    data-scrolled={hasScrolled}
                    className="sticky top-0 z-30 flex h-[var(--admin-header-height)] shrink-0 items-center justify-between gap-3 px-4 md:px-6"
                >
                    <div className="flex min-w-0 items-center gap-3">
                        <SidebarTrigger
                            aria-label={t('common.showHideSidebar')}
                        />
                        <span className="min-w-0 truncate font-semibold">
                            {appName}
                            <span className="hidden sm:inline">
                                {' '}
                                · {t('common.staff')}
                            </span>
                        </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <AdminLocaleToggle />
                        <AdminThemeToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    data-admin-topbar-notifications
                                    aria-label={t(
                                        'common.unreadNotifications',
                                        {
                                            count:
                                                notificationFeed?.unread_count ??
                                                0,
                                        },
                                    )}
                                    className="relative"
                                >
                                    <Bell />
                                    {(notificationFeed?.unread_count ?? 0) >
                                        0 && (
                                        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-xs leading-5 text-white">
                                            {notificationFeed?.unread_count}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                data-admin-notification-menu
                                align="end"
                                sideOffset={6}
                                collisionPadding={8}
                                className="w-[calc(100vw-1rem)] max-w-[360px]"
                            >
                                <DropdownMenuLabel
                                    data-admin-notification-menu-header
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span>{t('common.notifications')}</span>
                                    <Link
                                        href={notificationsIndex()}
                                        className="text-xs font-normal text-primary"
                                    >
                                        {t('common.viewAll')}
                                    </Link>
                                </DropdownMenuLabel>
                                {(notificationFeed?.unread_count ?? 0) > 0 && (
                                    <DropdownMenuItem
                                        onSelect={() =>
                                            router.post(
                                                readAllNotifications().url,
                                                {},
                                                { preserveScroll: true },
                                            )
                                        }
                                    >
                                        <CheckCheck aria-hidden="true" />
                                        {t('notifications.markAllRead')}
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                {notificationFeed?.latest.length ? (
                                    notificationFeed.latest.map(
                                        (notification) => (
                                            <DropdownMenuItem
                                                key={notification.id}
                                                data-admin-notification-row
                                                className="cursor-pointer items-start whitespace-normal"
                                                onSelect={(event) => {
                                                    event.preventDefault();
                                                    openNotification(
                                                        notification.id,
                                                        notification.url,
                                                    );
                                                }}
                                            >
                                                <NotificationTypeIcon
                                                    type={notification.type}
                                                />
                                                <span
                                                    data-admin-notification-copy
                                                >
                                                    <span
                                                        data-admin-notification-title
                                                    >
                                                        {notification.title}
                                                    </span>
                                                    <span
                                                        data-admin-notification-message
                                                    >
                                                        {notification.message}
                                                    </span>
                                                    <time
                                                        data-admin-notification-time
                                                        title={formatDateTime(
                                                            notification.created_at,
                                                        )}
                                                    >
                                                        {formatRelativeTime(
                                                            notification.created_at,
                                                            locale,
                                                        )}
                                                    </time>
                                                </span>
                                                <span
                                                    data-admin-unread-dot
                                                    aria-label={t(
                                                        'common.unreadNotifications',
                                                        { count: 1 },
                                                    )}
                                                />
                                            </DropdownMenuItem>
                                        ),
                                    )
                                ) : (
                                    <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                                        {t('common.noNotifications')}
                                    </p>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        {auth.user && <UserMenu user={auth.user} />}
                    </div>
                </header>
                <main
                    id={MAIN_CONTENT_ID}
                    data-admin-main
                    tabIndex={-1}
                    className="min-w-0 flex-1 p-4 outline-none md:p-6"
                >
                    <AdminPageTransition>
                        <AdminPageErrorBoundary
                            key={currentUrl}
                            fallback={pageErrorFallback}
                        >
                            <UnsavedChangesProvider>
                                {children}
                            </UnsavedChangesProvider>
                        </AdminPageErrorBoundary>
                    </AdminPageTransition>
                </main>
            </AppContent>
        </AppShell>
    );
}
