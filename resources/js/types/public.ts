export type NavigationItem = {
    id: number;
    name: string;
    slug: string;
    href: string;
    children: NavigationItem[];
};

export type PublicSite = {
    name: string;
    tagline: string;
    logo_url: string | null;
    home_url: string;
    social_links: { label: string; href: string }[];
    footer_links: { label: string; href: string }[];
    default_meta_description: string;
    secondary_calendar: boolean;
    day_periods: { label: string; start: string; end: string }[];
    server_time: string;
};

export type SeoMetadata = {
    title: string;
    site_name: string;
    description: string;
    canonical: string;
    type: 'website' | 'article';
    author?: string | null;
    image: string | null;
    json_ld: Record<string, unknown>;
};

export type PublicArticleCard = {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    published_at: string | null;
    is_sponsored: boolean;
    category: { name: string; slug: string | null } | null;
    author: { name: string; slug: string | null } | null;
    featured_image: {
        url: string | null;
        alt: string | null;
        srcset?: string | null;
        width?: number | null;
        height?: number | null;
    } | null;
};

export type HomepageSection = {
    id: number;
    name: string;
    slug: string;
    layout_type: string;
    source_type: 'manual' | 'latest' | 'category';
    featured_article_id: number | null;
    source_category: { name: string; slug: string | null } | null;
    items: PublicArticleCard[];
};

export type BreakingTickerItem = {
    id: number;
    headline: string;
    href: string;
};

export type NoticeStripMark = {
    type: 'bold' | 'italic' | 'underline' | 'link';
    attrs?: { href: string };
};

export type NoticeSpeedValue = 'slow' | 'normal' | 'fast';

export type NoticeStripTextNode = {
    type: 'text';
    text: string;
    marks?: NoticeStripMark[];
};

export type NoticeStripDocument = {
    type: 'doc';
    content: [{ type: 'paragraph'; content: NoticeStripTextNode[] }];
};

export type NoticeStripItem = {
    id: number;
    content: NoticeStripDocument;
    text: string;
    speed: NoticeSpeedValue;
    pixels_per_second: number;
};

export type BreakingPageItem = BreakingTickerItem & {
    article: PublicArticleCard;
};

export type ReaderSummary = {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    email_verified: boolean;
};

export type AdCreative = {
    id: number;
    title: string;
    type: 'image_banner' | 'html_code' | 'network_unit';
    width: number;
    height: number;
    image_url: string | null;
    /** Optional picture for screens narrower than 640px. */
    mobile_image_url?: string | null;
    mobile_width?: number | null;
    mobile_height?: number | null;
    target_url: string | null;
    html_code: string | null;
    network: {
        provider: string;
        publisher_id: string | null;
        slot_code: string;
    } | null;
};

export type AdPlacements = Record<string, AdCreative[]>;
