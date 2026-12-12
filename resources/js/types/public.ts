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
    logo_url: string;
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
    image: string;
    json_ld: Record<string, unknown>;
};
