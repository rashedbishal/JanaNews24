import { Link, router, usePage } from '@inertiajs/react';
import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react';
import { formatDate, toBongabdo } from '@/lib/bangla';
import { BreakingTicker } from '@/components/public/breaking-ticker';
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
    search as searchRoute,
    videos as videosRoute,
} from '@/routes/public';

type Props = {
    children: ReactNode;
};

/**
 * A native <details> keeps the submenu links in the server-rendered markup;
 * this adds the dismissal behaviour it lacks.
 */
function useDismissibleDetails() {
    const ref = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        function close(): void {
            ref.current?.removeAttribute('open');
        }

        function onClick(event: MouseEvent): void {
            const target = event.target as Element;

            // A click elsewhere, or on a link inside the submenu.
            if (!ref.current?.contains(target) || target.closest('a')) {
                close();
            }
        }

        function onKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape' && ref.current?.open) {
                const hadFocus = ref.current.contains(document.activeElement);
                close();

                if (hadFocus) {
                    ref.current.querySelector('summary')?.focus();
                }
            }
        }

        function onFocusIn(event: FocusEvent): void {
            if (!ref.current?.contains(event.target as Node)) {
                close();
            }
        }

        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('focusin', onFocusIn);
        const stopListening = router.on('navigate', close);

        return () => {
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('focusin', onFocusIn);
            stopListening();
        };
    }, []);

    return ref;
}

function DesktopNavigationItem({ item }: { item: NavigationItem }) {
    const detailsRef = useDismissibleDetails();

    return (
        <li className="flex items-center">
            <Link
                href={item.href}
                className="py-2.5 font-semibold hover:text-primary"
            >
                {item.name}
            </Link>
            {item.children.length > 0 && (
                <details ref={detailsRef} className="group relative">
                    <summary
                        aria-label={`${item.name} উপবিভাগ`}
                        className="cursor-pointer list-none px-1.5 py-2.5 hover:text-primary"
                    >
                        <span aria-hidden="true">⌄</span>
                    </summary>
                    <ul className="absolute top-full left-0 z-20 min-w-48 rounded-md border bg-popover p-2 shadow-lg">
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

function Wordmark({ name }: { name: string }) {
    const match = /^(.*?)(24)$/.exec(name);

    return (
        <span className="truncate font-serif text-2xl leading-tight font-extrabold sm:text-4xl">
            {match ? match[1] : name}
            {match && <span className="text-kicker">{match[2]}</span>}
        </span>
    );
}

function HeaderSearch() {
    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const query = new FormData(event.currentTarget).get('q');

        if (typeof query === 'string') {
            router.get(searchRoute.url(), { q: query.trim() });
        }
    }

    return (
        <form
            role="search"
            action={searchRoute.url()}
            onSubmit={submit}
            className="flex gap-2"
        >
            <input
                type="search"
                name="q"
                required
                maxLength={100}
                aria-label="সংবাদ খুঁজুন"
                placeholder="বিষয় বা শিরোনাম খুঁজুন"
                className="h-11 w-full min-w-0 rounded-lg border bg-card px-3.5 text-sm lg:w-64"
            />
            <button
                type="submit"
                className="h-11 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
                খুঁজুন
            </button>
        </form>
    );
}

function BottomNavigation({ homeUrl }: { homeUrl: string }) {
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
            className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t bg-card text-center text-sm font-semibold lg:hidden"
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
    usePublicFlash();
    // Covers the drawer's search form and the browser's back button.
    useEffect(() => router.on('navigate', () => setMenuOpen(false)), []);
    const showStickyAd =
        !stickyAdClosed && Boolean(adPlacements?.mobile_sticky_bottom?.length);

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
            <header>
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
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 lg:py-5">
                    <Link
                        href={publicSite.home_url}
                        className="flex min-w-0 flex-1 items-center gap-3"
                    >
                        <img
                            src={publicSite.logo_url}
                            alt=""
                            className="size-10 shrink-0 rounded-lg object-contain sm:size-13"
                        />
                        <span className="min-w-0">
                            <Wordmark name={publicSite.name} />
                            {publicSite.tagline && (
                                <span className="block truncate text-sm text-muted-foreground">
                                    {publicSite.tagline}
                                </span>
                            )}
                        </span>
                    </Link>
                    <div className="hidden items-center gap-2 lg:flex">
                        <HeaderSearch />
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
                            side="right"
                            className="overflow-y-auto p-0"
                            onClick={(event) => {
                                // Also closes for the current page's own link.
                                if ((event.target as Element).closest('a')) {
                                    setMenuOpen(false);
                                }
                            }}
                        >
                            <SheetHeader>
                                <SheetTitle>{publicSite.name}</SheetTitle>
                                <SheetDescription className="sr-only">
                                    প্রধান সংবাদ বিভাগসমূহ
                                </SheetDescription>
                            </SheetHeader>
                            <div className="px-4">
                                <HeaderSearch />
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
                <nav
                    aria-label="প্রধান নেভিগেশন"
                    className="hidden border-t-2 border-b border-t-foreground bg-card lg:block"
                >
                    <ul className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3.5 px-4">
                        {navigation.map((item) => (
                            <DesktopNavigationItem item={item} key={item.id} />
                        ))}
                    </ul>
                </nav>
                <div className="border-t-2 border-foreground lg:hidden" />
                <BreakingTicker items={breakingNews} />
                <NoticeStrip items={noticeStrips} />
            </header>
            <div id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
                {children}
            </div>
            {showStickyAd && (
                <AdSlot
                    placementKey="mobile_sticky_bottom"
                    onClose={() => setStickyAdClosed(true)}
                />
            )}
            <BottomNavigation homeUrl={publicSite.home_url} />
            <footer className="mt-12 border-t-2 border-foreground bg-card">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-2">
                    <div className="space-y-4">
                        <Link href={publicSite.home_url} className="block">
                            <Wordmark name={publicSite.name} />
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
