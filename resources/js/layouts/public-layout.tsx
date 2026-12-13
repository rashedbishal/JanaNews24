import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { formatDate, toBongabdo } from '@/lib/bangla';
import { BreakingTicker } from '@/components/public/breaking-ticker';
import { NoticeStrip } from '@/components/public/notice-strip';
import { AdSlot } from '@/components/public/ad-slot';
import { NewsletterSignup } from '@/components/public/newsletter-signup';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import type {
    BreakingTickerItem,
    NavigationItem,
    NoticeStripItem,
    PublicSite,
} from '@/types/public';
import type { PageProps } from '@/types/ui';
import { account, login, logout, register } from '@/routes/reader';
import { index as bookmarksRoute } from '@/routes/reader/bookmarks';

type Props = {
    children: ReactNode;
};

function DesktopNavigationItem({ item }: { item: NavigationItem }) {
    return (
        <li className="flex items-center gap-1">
            <Link
                href={item.href}
                className="rounded px-2 py-2 text-sm font-medium hover:bg-muted"
            >
                {item.name}
            </Link>
            {item.children.length > 0 && (
                <details className="group relative">
                    <summary
                        aria-label={`${item.name} উপবিভাগ`}
                        className="cursor-pointer list-none rounded px-2 py-2 text-sm hover:bg-muted"
                    >
                        <span aria-hidden="true">⌄</span>
                    </summary>
                    <ul className="absolute top-full left-0 z-20 min-w-48 rounded-md border bg-background p-2 shadow-lg">
                        {item.children.map((child) => (
                            <li key={child.id}>
                                <Link
                                    href={child.href}
                                    className="block rounded px-3 py-2 text-sm hover:bg-muted"
                                >
                                    {child.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </li>
    );
}

function MobileNavigationItem({ item }: { item: NavigationItem }) {
    return (
        <li className="border-b last:border-b-0">
            <Link
                href={item.href}
                className="block px-4 py-3 font-medium hover:bg-muted"
            >
                {item.name}
            </Link>
            {item.children.length > 0 && (
                <ul className="border-t bg-muted/40 py-1">
                    {item.children.map((child) => (
                        <li key={child.id}>
                            <Link
                                href={child.href}
                                className="block px-7 py-2 text-sm hover:bg-muted"
                            >
                                {child.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}

export default function PublicLayout({ children }: Props) {
    const {
        navigation,
        publicSite,
        breakingNews = [],
        noticeStrips = [],
        reader,
        adPlacements,
    } = usePage<
        PageProps<{
            navigation?: NavigationItem[];
            publicSite?: PublicSite;
            breakingNews?: BreakingTickerItem[];
            noticeStrips?: NoticeStripItem[];
            adPlacements?: PageProps['adPlacements'];
        }>
    >().props;

    if (!navigation || !publicSite) {
        throw new Error(
            'Public layout requires public navigation and site settings.',
        );
    }

    const date = formatDate(publicSite.server_time, 'D, d F Y');

    return (
        <div
            className={`min-h-svh bg-background text-foreground ${
                adPlacements?.mobile_sticky_bottom?.length
                    ? 'pb-32 md:pb-0'
                    : ''
            }`}
        >
            <header className="border-b">
                <div className="border-b bg-muted/40">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-sm">
                        <p>
                            {date}
                            {publicSite.secondary_calendar
                                ? ` · ${toBongabdo(publicSite.server_time)}`
                                : ''}
                        </p>
                        {publicSite.tagline && (
                            <p className="hidden text-muted-foreground sm:block">
                                {publicSite.tagline}
                            </p>
                        )}
                    </div>
                </div>
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
                    <Link
                        href={publicSite.home_url}
                        className="flex min-w-0 items-center gap-3"
                    >
                        <img
                            src={publicSite.logo_url}
                            alt=""
                            className="size-12 shrink-0 rounded object-contain"
                        />
                        <span className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                            {publicSite.name}
                        </span>
                    </Link>
                    <nav aria-label="প্রধান নেভিগেশন" className="hidden lg:block">
                        <ul className="flex items-center gap-1">
                            {navigation.map((item) => (
                                <DesktopNavigationItem
                                    item={item}
                                    key={item.id}
                                />
                            ))}
                        </ul>
                    </nav>
                    <div className="hidden items-center gap-3 lg:flex">
                        {reader ? (
                            <>
                                <span className="max-w-36 truncate text-sm font-medium">
                                    {reader.name}
                                </span>
                                <Link
                                    href={bookmarksRoute()}
                                    className="text-sm hover:underline"
                                >
                                    বুকমার্ক
                                </Link>
                                <Link
                                    href={account()}
                                    className="text-sm hover:underline"
                                >
                                    অ্যাকাউন্ট
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => router.post(logout.url())}
                                    className="rounded border px-3 py-2 text-sm hover:bg-muted"
                                >
                                    লগআউট
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    href={login()}
                                    className="text-sm hover:underline"
                                >
                                    লগইন
                                </Link>
                                <Link
                                    href={register()}
                                    className="rounded border px-3 py-2 text-sm hover:bg-muted"
                                >
                                    নিবন্ধন
                                </Link>
                            </>
                        )}
                    </div>
                    <Sheet>
                        <SheetTrigger className="rounded-md border px-4 py-2 font-medium lg:hidden">
                            মেনু
                        </SheetTrigger>
                        <SheetContent
                            side="right"
                            className="overflow-y-auto p-0"
                        >
                            <SheetHeader>
                                <SheetTitle>{publicSite.name}</SheetTitle>
                                <SheetDescription className="sr-only">
                                    প্রধান সংবাদ বিভাগসমূহ
                                </SheetDescription>
                            </SheetHeader>
                            <nav aria-label="মোবাইল নেভিগেশন">
                                <ul>
                                    {navigation.map((item) => (
                                        <MobileNavigationItem
                                            item={item}
                                            key={item.id}
                                        />
                                    ))}
                                </ul>
                            </nav>
                            <div className="grid gap-3 border-t p-4">
                                {reader ? (
                                    <>
                                        <span className="font-medium">
                                            {reader.name}
                                        </span>
                                        <Link
                                            href={bookmarksRoute()}
                                            className="text-sm hover:underline"
                                        >
                                            বুকমার্ক
                                        </Link>
                                        <Link
                                            href={account()}
                                            className="text-sm hover:underline"
                                        >
                                            অ্যাকাউন্ট
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.post(logout.url())
                                            }
                                            className="w-full rounded border px-3 py-2 text-left text-sm"
                                        >
                                            লগআউট
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            href={login()}
                                            className="text-sm hover:underline"
                                        >
                                            লগইন
                                        </Link>
                                        <Link
                                            href={register()}
                                            className="text-sm hover:underline"
                                        >
                                            নিবন্ধন
                                        </Link>
                                    </>
                                )}
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
                <NoticeStrip items={noticeStrips} />
                <BreakingTicker items={breakingNews} />
            </header>
            {children}
            <AdSlot placementKey="mobile_sticky_bottom" />
            <footer className="mt-12 border-t bg-muted/30">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-[1fr_auto]">
                    <div className="space-y-4">
                        <Link
                            href={publicSite.home_url}
                            className="text-xl font-bold"
                        >
                            {publicSite.name}
                        </Link>
                        {publicSite.footer_links.length > 0 && (
                            <nav aria-label="ফুটার নেভিগেশন">
                                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                                    {publicSite.footer_links.map((link) => (
                                        <li key={link.href}>
                                            <Link
                                                href={link.href}
                                                className="hover:underline"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        )}
                        <NewsletterSignup />
                    </div>
                    <div className="space-y-4 md:text-right">
                        {publicSite.social_links.length > 0 && (
                            <nav aria-label="সামাজিক যোগাযোগমাধ্যম">
                                <ul className="flex flex-wrap gap-4 md:justify-end">
                                    {publicSite.social_links.map((link) => (
                                        <li key={link.href}>
                                            <a
                                                href={link.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm hover:underline"
                                            >
                                                {link.label}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        )}
                        <p className="text-sm text-muted-foreground">
                            © {formatDate(publicSite.server_time, 'Y')}{' '}
                            {publicSite.name} — সর্বস্বত্ব সংরক্ষিত।
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
