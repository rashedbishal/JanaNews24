import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    BarChart3,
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
import { useEffect, type ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import AppLogo from '@/components/app-logo';
import { AppShell } from '@/components/app-shell';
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
import { index as advertisingIndex } from '@/routes/admin/advertising';
import { index as commentsIndex } from '@/routes/admin/comments';
import { index as newsletterIndex } from '@/routes/admin/newsletter';
import { index as analyticsIndex } from '@/routes/admin/analytics';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import {
    index as notificationsIndex,
    read as readNotification,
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
    notifications: NotificationSummary | null;
};

type ModuleItem = {
    title: string;
    icon: LucideIcon;
    permissions: string[];
    href?: string;
};

const moduleItems: ModuleItem[] = [
    {
        title: 'সংবাদ',
        icon: FileText,
        permissions: [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
        ],
        href: articlesIndex().url,
    },
    {
        title: 'বিভাগ',
        icon: FolderTree,
        permissions: ['categories.manage'],
        href: categoriesIndex().url,
    },
    {
        title: 'ট্যাগ',
        icon: Tags,
        permissions: ['tags.manage'],
        href: tagsIndex().url,
    },
    {
        title: 'ছবি ও মিডিয়া',
        icon: Image,
        permissions: ['media.upload', 'media.delete'],
        href: mediaIndex().url,
    },
    {
        title: 'ছবির গ্যালারি',
        icon: Image,
        permissions: ['galleries.manage'],
        href: galleriesIndex().url,
    },
    {
        title: 'ভিডিও',
        icon: Video,
        permissions: ['videos.manage'],
        href: externalVideosIndex().url,
    },
    {
        title: 'অবদানকারী',
        icon: Users,
        permissions: ['contributors.manage'],
        href: contributorsIndex().url,
    },
    {
        title: 'হোমপেজ',
        icon: Home,
        permissions: ['homepage.manage'],
        href: homepageIndex().url,
    },
    {
        title: 'ব্রেকিং নিউজ',
        icon: Radio,
        permissions: ['breaking_news.manage'],
        href: breakingNewsIndex().url,
    },
    {
        title: 'মন্তব্য',
        icon: MessageSquare,
        permissions: ['comments.moderate'],
        href: commentsIndex().url,
    },
    {
        title: 'নিউজলেটার',
        icon: Mail,
        permissions: ['settings.manage'],
        href: newsletterIndex().url,
    },
    {
        title: 'অ্যানালিটিক্স',
        icon: BarChart3,
        permissions: ['analytics.view'],
        href: analyticsIndex().url,
    },
    {
        title: 'বিজ্ঞাপন',
        icon: Megaphone,
        permissions: ['advertisements.manage'],
        href: advertisingIndex().url,
    },
];

function UserMenu({ user }: { user: User }) {
    const getInitials = useInitials();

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
                    <Link href={profileSettings()}>প্রোফাইল ও সেটিংস</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link
                        href={logout()}
                        method="post"
                        as="button"
                        className="w-full"
                    >
                        লগআউট
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function AdminLayout({ children }: Props) {
    const { app, auth, flash, notifications } = usePage<SharedProps>().props;
    const { isCurrentUrl } = useCurrentUrl();
    const can = useCan();

    useEffect(() => {
        const interval = window.setInterval(() => {
            router.reload({
                only: ['notifications'],
            });
        }, 60_000);

        return () => window.clearInterval(interval);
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
                        <SidebarGroupLabel>সম্পাদকীয়</SidebarGroupLabel>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl(dashboard())}
                                    tooltip="ড্যাশবোর্ড"
                                >
                                    <Link href={dashboard()} prefetch>
                                        <LayoutDashboard />
                                        <span>ড্যাশবোর্ড</span>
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
                                                tooltip={title}
                                            >
                                                <Link href={href} prefetch>
                                                    <Icon />
                                                    <span>{title}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        ) : (
                                            <SidebarMenuButton disabled>
                                                <Icon />
                                                <span>{title}</span>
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
                                        tooltip="সম্পাদকীয় পর্যালোচনা"
                                    >
                                        <Link href={reviewIndex()} prefetch>
                                            <ClipboardCheck />
                                            <span>পর্যালোচনা</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                        </SidebarMenu>
                    </SidebarGroup>
                    <SidebarGroup>
                        <SidebarGroupLabel>সিস্টেম</SidebarGroupLabel>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isCurrentUrl(profileSettings())}
                                    tooltip="সেটিংস"
                                >
                                    <Link href={profileSettings()} prefetch>
                                        <Settings />
                                        <span>সেটিংস</span>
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
                                        tooltip="সাইট সেটিংস"
                                    >
                                        <Link
                                            href={siteSettingsIndex()}
                                            prefetch
                                        >
                                            <Settings />
                                            <span>সাইট সেটিংস</span>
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
                                        tooltip="অডিট লগ"
                                    >
                                        <Link href={auditLogsIndex()} prefetch>
                                            <ClipboardList />
                                            <span>অডিট লগ</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {can('users.manage') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(usersIndex())}
                                        tooltip="কর্মী ব্যবস্থাপনা"
                                    >
                                        <Link href={usersIndex()} prefetch>
                                            <UserCog />
                                            <span>কর্মী ব্যবস্থাপনা</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            )}
                            {can('roles.manage') && (
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(rolesIndex())}
                                        tooltip="ভূমিকা ও অনুমতি"
                                    >
                                        <Link href={rolesIndex()} prefetch>
                                            <ShieldCheck />
                                            <span>ভূমিকা ও অনুমতি</span>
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
                        <SidebarTrigger aria-label="সাইডবার দেখান বা লুকান" />
                        <span className="font-semibold">
                            {app.name} · নিউজরুম
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`বিজ্ঞপ্তি, অপঠিত ${notifications?.unread_count ?? 0}টি`}
                                    className="relative"
                                >
                                    <Bell />
                                    {(notifications?.unread_count ?? 0) > 0 && (
                                        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-[10px] leading-5 text-destructive-foreground">
                                            {notifications?.unread_count}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-80">
                                <DropdownMenuLabel className="flex items-center justify-between gap-3">
                                    <span>বিজ্ঞপ্তি</span>
                                    <Link
                                        href={notificationsIndex()}
                                        className="text-xs font-normal text-primary"
                                    >
                                        সব দেখুন
                                    </Link>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {notifications?.latest.length ? (
                                    notifications.latest.map((notification) => (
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
                                    ))
                                ) : (
                                    <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                                        নতুন কোনো বিজ্ঞপ্তি নেই।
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
