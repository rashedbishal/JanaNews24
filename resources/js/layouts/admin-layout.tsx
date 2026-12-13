import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    BarChart3,
    BellRing,
    ChevronDown,
    ClipboardCheck,
    ClipboardList,
    FileText,
    FolderTree,
    Image,
    LayoutDashboard,
    MessageSquare,
    Mail,
    Megaphone,
    Home,
    Radio,
    Settings,
    ShieldCheck,
    Tags,
    Users,
    UserCog,
    Video,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import AppLogo from '@/components/app-logo';
import { AppShell } from '@/components/app-shell';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
import { FlashToaster } from '@/components/admin/flash-toaster';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { useInitials } from '@/hooks/use-initials';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useT, type TranslationKey } from '@/i18n';
import { useCan } from '@/lib/can';
import { dashboard } from '@/routes/admin';
import { index as articlesIndex } from '@/routes/admin/articles';
import { index as rolesIndex } from '@/routes/admin/roles';
import { index as usersIndex } from '@/routes/admin/users';
import { index as categoriesIndex } from '@/routes/admin/categories';
import { index as tagsIndex } from '@/routes/admin/tags';
import { index as contributorsIndex } from '@/routes/admin/contributors';
import { index as mediaIndex } from '@/routes/admin/media';
import { index as galleriesIndex } from '@/routes/admin/galleries';
import { index as externalVideosIndex } from '@/routes/admin/external-videos';
import { index as reviewIndex } from '@/routes/admin/review';
import { index as homepageIndex } from '@/routes/admin/homepage';
import { index as breakingNewsIndex } from '@/routes/admin/breaking-news';
import { index as noticeStripsIndex } from '@/routes/admin/notice-strips';
import { index as advertisingIndex } from '@/routes/admin/advertising';
import { index as commentsIndex } from '@/routes/admin/comments';
import { index as newsletterIndex } from '@/routes/admin/newsletter';
import { index as analyticsIndex } from '@/routes/admin/analytics';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import {
    index as notificationsIndex,
    read as readNotification,
    summary as notificationsSummaryRoute,
} from '@/routes/admin/notifications';
import { edit as profileSettings } from '@/routes/admin/settings/profile';
import { index as siteSettingsIndex } from '@/routes/admin/settings';
import { logout } from '@/routes';
import type { Auth, Flash, NotificationSummary, User } from '@/types';

type Props = {
    children: ReactNode;
};

type SharedProps = {
    app: { name: string };
    auth: Auth;
    flash: Flash;
    sidebarOpen: boolean;
    notificationFeed: NotificationSummary | null;
};

type ModuleItem = {
    title: TranslationKey;
    icon: LucideIcon;
    permissions: string[];
    href?: string;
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
            'url' in notification &&
            (notification.url === null || typeof notification.url === 'string'),
    );
}

const moduleItems: ModuleItem[] = [
    {
        title: 'nav.articles',
        icon: FileText,
        permissions: [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
        ],
        href: articlesIndex().url,
    },
    {
        title: 'nav.categories',
        icon: FolderTree,
        permissions: ['categories.manage'],
        href: categoriesIndex().url,
    },
    {
        title: 'nav.tags',
        icon: Tags,
        permissions: ['tags.manage'],
        href: tagsIndex().url,
    },
    {
        title: 'nav.media',
        icon: Image,
        permissions: ['media.upload', 'media.delete'],
        href: mediaIndex().url,
    },
    {
        title: 'nav.galleries',
        icon: Image,
        permissions: ['galleries.manage'],
        href: galleriesIndex().url,
    },
    {
        title: 'nav.videos',
        icon: Video,
        permissions: ['videos.manage'],
        href: externalVideosIndex().url,
    },
    {
        title: 'nav.contributors',
        icon: Users,
        permissions: ['contributors.manage'],
        href: contributorsIndex().url,
    },
    {
        title: 'nav.homepage',
        icon: Home,
        permissions: ['homepage.manage'],
        href: homepageIndex().url,
    },
    {
        title: 'nav.breakingNews',
        icon: Radio,
        permissions: ['breaking_news.manage'],
        href: breakingNewsIndex().url,
    },
    {
        title: 'nav.noticeStrips',
        icon: BellRing,
        permissions: ['notice_strips.manage'],
        href: noticeStripsIndex().url,
    },
    {
        title: 'nav.comments',
        icon: MessageSquare,
        permissions: ['comments.moderate'],
        href: commentsIndex().url,
    },
    {
        title: 'nav.newsletter',
        icon: Mail,
        permissions: ['settings.manage'],
        href: newsletterIndex().url,
    },
    {
        title: 'nav.analytics',
        icon: BarChart3,
        permissions: ['analytics.view'],
        href: analyticsIndex().url,
    },
    {
        title: 'nav.advertising',
        icon: Megaphone,
        permissions: ['advertisements.manage'],
        href: advertisingIndex().url,
    },
];

function UserMenu({ user }: { user: User }) {
    const getInitials = useInitials();
    const { t } = useT();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                    <Avatar className="size-8">
                        <AvatarImage
                            src={user.avatar ?? undefined}
                            alt={user.name}
                        />
                        <AvatarFallback>
                            {getInitials(user.name)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-40 truncate text-sm md:inline">
                        {user.name}
                    </span>
                    <ChevronDown className="size-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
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
                    <Link href={profileSettings()}>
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
    const {
        app,
        auth,
        flash,
        notificationFeed: initialNotificationFeed,
    } = usePage<SharedProps>().props;
    const [notificationFeed, setNotificationFeed] = useState(
        initialNotificationFeed,
    );
    const { isCurrentUrl } = useCurrentUrl();
    const can = useCan();
    const { t } = useT();

    useEffect(() => {
        setNotificationFeed(initialNotificationFeed);
    }, [initialNotificationFeed]);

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

    return (
        <AppShell variant="sidebar">
            <FlashToaster flash={flash} />
            <Sidebar collapsible="icon" variant="inset">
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
                            {moduleItems
                                .filter(({ permissions }) =>
                                    permissions.some((permission) =>
                                        can(permission),
                                    ),
                                )
                                .map(({ title, icon: Icon, href }) => (
                                    <SidebarMenuItem key={title}>
                                        {href ? (
                                            <SidebarMenuButton
                                                asChild
                                                isActive={isCurrentUrl(href)}
                                                tooltip={t(title)}
                                            >
                                                <Link href={href} prefetch>
                                                    <Icon />
                                                    <span className="min-w-0 truncate">
                                                        {t(title)}
                                                    </span>
                                                </Link>
                                            </SidebarMenuButton>
                                        ) : (
                                            <SidebarMenuButton disabled>
                                                <Icon />
                                                <span className="min-w-0 truncate">
                                                    {t(title)}
                                                </span>
                                            </SidebarMenuButton>
                                        )}
                                    </SidebarMenuItem>
                                ))}
                            {(can('articles.claim') ||
                                can('articles.reassign')) && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(reviewIndex())}
                                        tooltip={t('nav.review')}
                                    >
                                        <Link href={reviewIndex()} prefetch>
                                            <ClipboardCheck />
                                            <span>{t('nav.review')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                        </SidebarMenu>
                    </SidebarGroup>
                    <SidebarGroup>
                        <SidebarGroupLabel>{t('nav.system')}</SidebarGroupLabel>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl(profileSettings())}
                                    tooltip={t('nav.settings')}
                                >
                                    <Link href={profileSettings()} prefetch>
                                        <Settings />
                                        <span>{t('nav.settings')}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            {can('settings.manage') && (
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
                                            <Settings />
                                            <span>{t('nav.siteSettings')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {can('audit_logs.view') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(
                                            auditLogsIndex(),
                                        )}
                                        tooltip={t('nav.auditLogs')}
                                    >
                                        <Link href={auditLogsIndex()} prefetch>
                                            <ClipboardList />
                                            <span>{t('nav.auditLogs')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {can('users.manage') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(usersIndex())}
                                        tooltip={t('nav.users')}
                                    >
                                        <Link href={usersIndex()} prefetch>
                                            <UserCog />
                                            <span>{t('nav.users')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {can('roles.manage') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(rolesIndex())}
                                        tooltip={t('nav.roles')}
                                    >
                                        <Link href={rolesIndex()} prefetch>
                                            <ShieldCheck />
                                            <span>{t('nav.roles')}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                        </SidebarMenu>
                    </SidebarGroup>
                </SidebarContent>

                {auth.user && (
                    <SidebarFooter className="text-sm text-sidebar-foreground">
                        <span className="truncate px-2">{auth.user.name}</span>
                    </SidebarFooter>
                )}
            </Sidebar>

            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4 md:px-6">
                    <div className="flex items-center gap-3">
                        <SidebarTrigger
                            aria-label={t('common.showHideSidebar')}
                        />
                        <span className="max-w-[40vw] truncate font-semibold">
                            {app.name} · {t('common.staff')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <AdminLocaleToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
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
                                        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-[10px] leading-5 text-destructive-foreground">
                                            {notificationFeed?.unread_count}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-80">
                                <DropdownMenuLabel className="flex items-center justify-between gap-3">
                                    <span>{t('common.notifications')}</span>
                                    <Link
                                        href={notificationsIndex()}
                                        className="text-xs font-normal text-primary"
                                    >
                                        {t('common.viewAll')}
                                    </Link>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {notificationFeed?.latest.length ? (
                                    notificationFeed.latest.map(
                                        (notification) => (
                                            <DropdownMenuItem
                                                key={notification.id}
                                                className="cursor-pointer items-start whitespace-normal"
                                                onSelect={(event) => {
                                                    event.preventDefault();
                                                    openNotification(
                                                        notification.id,
                                                        notification.url,
                                                    );
                                                }}
                                            >
                                                <span className="space-y-1">
                                                    <span className="block font-medium">
                                                        {notification.title}
                                                    </span>
                                                    <span className="block text-xs text-muted-foreground">
                                                        {notification.message}
                                                    </span>
                                                </span>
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
                <main className="flex-1 p-4 md:p-6">{children}</main>
            </AppContent>
        </AppShell>
    );
}
