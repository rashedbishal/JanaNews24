import { Link, router, usePage } from '@inertiajs/react';
import BrandWordmark from '@/components/brand-wordmark';
import { DesktopNavigation } from '@/components/public/desktop-navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePublicFormat } from '@/hooks/use-public-format';
import { BreakingTicker } from '@/components/public/breaking-ticker';
import { HeaderSearch } from '@/components/public/header-search';
import { NoticeStrip } from '@/components/public/notice-strip';
import { AdSlot } from '@/components/public/ad-slot';
import { NewsletterSignup } from '@/components/public/newsletter-signup';
import { ThemeToggle } from '@/components/public/theme-toggle';
import { MAIN_CONTENT_ID, SkipLink } from '@/components/skip-link';
import { usePublicFlash } from '@/hooks/use-public-flash';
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
import {
    latest as latestRoute,
    photos as photosRoute,
    videos as videosRoute,
} from '@/routes/public';

type Props = {
    children: ReactNode;
};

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

/** True while the reader is scrolling down the page, away from its top. */
function useScrollingDown() {
    const [down, setDown] = useState(false);

    useEffect(() => {
        let last = window.scrollY;

        function onScroll(): void {
            const y = window.scrollY;

            // Ignore jitter, and keep the bar near the top of the page.
            if (Math.abs(y - last) > 8) {
                setDown(y > last && y > 120);
                last = y;
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return down;
}

/**
 * Reports when the element has scrolled out of view above the viewport, and
 * keeps `--masthead-h` on the sticky block as the element's height so the
 * block can slide that far up and leave only its lower rows stuck.
 */
function useMastheadStuck() {
    const mastheadRef = useRef<HTMLDivElement>(null);
    const stickyRef = useRef<HTMLDivElement>(null);
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        const masthead = mastheadRef.current;
        const sticky = stickyRef.current;

        if (!masthead || !sticky) {
            return;
        }

        const measure = () =>
            sticky.style.setProperty(
                '--masthead-h',
                `${masthead.offsetHeight}px`,
            );
        const update = () => {
            const mastheadScrolled =
                masthead.getBoundingClientRect().bottom <= 0;

            setStuck(mastheadScrolled);
            document.documentElement.style.setProperty(
                '--public-related-top',
                `${sticky.offsetHeight - (mastheadScrolled ? masthead.offsetHeight : 0) + 16}px`,
            );
        };
        const resizeObserver = new ResizeObserver(() => {
            measure();
            update();
        });

        resizeObserver.observe(masthead);
        measure();
        update();
        window.addEventListener('scroll', update, { passive: true });

        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('scroll', update);
            document.documentElement.style.removeProperty(
                '--public-related-top',
            );
        };
    }, []);

    return { mastheadRef, stickyRef, stuck };
}

function BottomNavigation({
    homeUrl,
    hidden,
}: {
    homeUrl: string;
    hidden: boolean;
}) {
    const { url } = usePage();
    const path = url.split('?')[0];
    const items = [
        { label: 'প্রচ্ছদ', href: homeUrl },
        { label: 'সর্বশেষ', href: latestRoute.url() },
        { label: 'ভিডিও', href: videosRoute.url() },
        { label: 'ছবি', href: photosRoute.url() },
        { label: 'সংরক্ষিত', href: bookmarksRoute.url() },
    ];

    return (
        <nav
            aria-label="দ্রুত নেভিগেশন"
            className={`fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t bg-card text-center text-sm font-semibold transition-transform focus-within:translate-y-0 motion-reduce:transition-none lg:hidden ${
                hidden ? 'translate-y-full' : ''
            }`}
        >
            {items.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    aria-current={path === item.href ? 'page' : undefined}
                    className="flex items-center justify-center border-t-[3px] border-transparent aria-[current=page]:border-primary aria-[current=page]:text-primary"
                >
                    {item.label}
                </Link>
            ))}
        </nav>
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
    // The layout persists across visits, so a closed ad stays closed until reload.
    const [stickyAdClosed, setStickyAdClosed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const { mastheadRef, stickyRef, stuck: navStuck } = useMastheadStuck();
    const { formatDate, toBongabdo } = usePublicFormat();
    usePublicFlash();
    const scrollingDown = useScrollingDown();
    // Covers the drawer's search form and the browser's back button.
    useEffect(() => router.on('navigate', () => setMenuOpen(false)), []);
    // Never over a sign-in or account form.
    const onAccountPage = usePage().url.startsWith('/account');
    const showStickyAd =
        !onAccountPage &&
        !stickyAdClosed &&
        Boolean(adPlacements?.mobile_sticky_bottom?.length);

    if (!navigation || !publicSite) {
        throw new Error(
            'Public layout requires public navigation and site settings.',
        );
    }

    const date = formatDate(publicSite.server_time, 'D, d F Y');

    return (
        <div
            className={`min-h-svh bg-background text-foreground lg:pb-0 ${
                showStickyAd ? 'pb-48 md:pb-16' : 'pb-14'
            }`}
        >
            <SkipLink label="মূল অংশে যান" />
            {/* No box of its own, so the sticky rows can stick to the page. */}
            <header className="contents">
                <div className="border-b">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-sm text-muted-foreground">
                        <p>
                            {date}
                            {publicSite.secondary_calendar
                                ? ` · ${toBongabdo(publicSite.server_time)}`
                                : ''}
                        </p>
                        <div className="flex items-center gap-4">
                            <ThemeToggle />
                            <div className="hidden items-center gap-4 lg:flex">
                                {reader ? (
                                    <>
                                        <span className="max-w-36 truncate font-medium text-foreground">
                                            {reader.name}
                                        </span>
                                        <Link
                                            href={account()}
                                            className="hover:text-primary"
                                        >
                                            অ্যাকাউন্ট
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.post(logout.url())
                                            }
                                            className="hover:text-primary"
                                        >
                                            লগআউট
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            href={login()}
                                            className="hover:text-primary"
                                        >
                                            লগইন
                                        </Link>
                                        <Link
                                            href={register()}
                                            className="hover:text-primary"
                                        >
                                            নিবন্ধন
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                {/* One sticky block: from lg it slides up by the masthead's
                    height, so the nav, breaking bar and notice strip stay.
                    Below lg, scrolling down leaves only the breaking bar; the
                    hidden notice keeps its space, so the page does not jump. */}
                <div
                    ref={stickyRef}
                    className={`sticky top-0 z-30 bg-background transition-[top] motion-reduce:transition-none lg:top-[calc(var(--masthead-h,0px)*-1)] ${
                        navStuck ? 'lg:shadow-md' : ''
                    } ${
                        scrollingDown
                            ? 'max-lg:pointer-events-none max-lg:top-[calc(var(--masthead-h,0px)*-1)] max-lg:bg-transparent max-lg:*:pointer-events-auto max-lg:focus-within:top-0'
                            : ''
                    }`}
                >
                    <div
                        ref={mastheadRef}
                        className="border-b bg-background lg:border-b-0"
                    >
                        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-1.5 lg:py-3">
                            <Link
                                href={publicSite.home_url}
                                className="flex min-w-0 flex-1 items-center gap-3"
                            >
                                {publicSite.logo_url && (
                                    <img
                                        src={publicSite.logo_url}
                                        alt=""
                                        className="size-9 shrink-0 rounded-lg object-contain sm:size-13"
                                    />
                                )}
                                <span className="min-w-0">
                                    <BrandWordmark
                                        name={publicSite.name}
                                        className="h-8 sm:h-11"
                                    />
                                    {publicSite.tagline && (
                                        <span className="hidden truncate text-sm text-muted-foreground sm:block">
                                            {publicSite.tagline}
                                        </span>
                                    )}
                                </span>
                            </Link>
                            <div className="hidden items-center gap-2 lg:flex">
                                <HeaderSearch id="desktop-header-search" />
                                <Link
                                    href={bookmarksRoute()}
                                    className="flex h-11 items-center rounded-lg border px-4 text-sm font-medium hover:text-primary"
                                >
                                    সংরক্ষিত খবর
                                </Link>
                            </div>
                            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                                <SheetTrigger className="h-11 rounded-lg border px-4 font-medium lg:hidden">
                                    মেনু
                                </SheetTrigger>
                                <SheetContent
                                    closeLabel="বন্ধ করুন"
                                    side="right"
                                    className="overflow-y-auto p-0"
                                    onClick={(event) => {
                                        // Also closes for the current page's own link.
                                        if (
                                            (event.target as Element).closest(
                                                'a',
                                            )
                                        ) {
                                            setMenuOpen(false);
                                        }
                                    }}
                                >
                                    <SheetHeader>
                                        <SheetTitle>
                                            {publicSite.name}
                                        </SheetTitle>
                                        <SheetDescription className="sr-only">
                                            প্রধান সংবাদ বিভাগসমূহ
                                        </SheetDescription>
                                    </SheetHeader>
                                    <div className="px-4">
                                        <HeaderSearch id="mobile-header-search" />
                                    </div>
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
                                                        router.post(
                                                            logout.url(),
                                                        )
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
                    </div>
                    <nav
                        aria-label="প্রধান নেভিগেশন"
                        className="hidden border-t-2 border-b border-t-foreground bg-card lg:block"
                    >
                        <div className="mx-auto flex max-w-7xl items-center">
                            {navStuck && (
                                <Link
                                    href={publicSite.home_url}
                                    aria-label={publicSite.name}
                                    className="ml-4 shrink-0"
                                >
                                    <img
                                        src={
                                            publicSite.logo_url ??
                                            '/brand/mark.png'
                                        }
                                        alt=""
                                        className="size-8 rounded-md object-contain"
                                    />
                                </Link>
                            )}
                            <DesktopNavigation items={navigation} />
                        </div>
                    </nav>
                    <BreakingTicker items={breakingNews} />
                    <div className={scrollingDown ? 'max-lg:invisible' : ''}>
                        <NoticeStrip items={noticeStrips} />
                    </div>
                </div>
            </header>
            <div id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
                {children}
            </div>
            {showStickyAd && (
                <AdSlot
                    placementKey="mobile_sticky_bottom"
                    lowered={scrollingDown}
                    onClose={() => setStickyAdClosed(true)}
                />
            )}
            <BottomNavigation
                homeUrl={publicSite.home_url}
                hidden={scrollingDown}
            />
            <footer className="mt-12 border-t-2 border-foreground bg-card">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-2">
                    <div className="space-y-4">
                        <Link href={publicSite.home_url} className="block">
                            <BrandWordmark
                                name={publicSite.name}
                                className="h-10"
                            />
                        </Link>
                        {publicSite.footer_links.length > 0 && (
                            <nav aria-label="ফুটার নেভিগেশন">
                                <ul className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
                                    {publicSite.footer_links.map((link) => (
                                        <li key={link.href}>
                                            <Link
                                                href={link.href}
                                                className="hover:text-primary"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        )}
                        {publicSite.social_links.length > 0 && (
                            <nav aria-label="সামাজিক যোগাযোগমাধ্যম">
                                <ul className="flex flex-wrap gap-4">
                                    {publicSite.social_links.map((link) => (
                                        <li key={link.href}>
                                            <a
                                                href={link.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm hover:text-primary"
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
                    <div className="md:justify-self-end">
                        <NewsletterSignup />
                    </div>
                </div>
            </footer>
        </div>
    );
}
