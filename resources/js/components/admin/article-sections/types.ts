import type { JSONContent } from '@tiptap/core';
import type { ArticleStatus } from '@/types';

export type AuthorDraft = {
    contributor_id: number;
    contribution: string | null;
};

export type LocationDraft = {
    division_id: string;
    district_id: string;
    upazila_id: string;
};

export type AttachmentDraft = {
    media_id: number | null;
    external_video_id: number | null;
    order: number;
    caption_override: string | null;
    label?: string;
};

export type DraftData = {
    title: string;
    slug: string;
    subtitle: string;
    summary: string;
    body: JSONContent;
    primary_category_id: string;
    secondary_category_ids: string[];
    tag_ids: string[];
    authors: AuthorDraft[];
    featured_media_id: number | null;
    featured_image_caption: string;
    featured_image_credit: string;
    attached_media: AttachmentDraft[];
    locations: LocationDraft[];
    meta_title: string;
    meta_description: string;
    canonical_url: string;
    is_sponsored: boolean;
    sponsor_name: string;
    allow_comments: boolean;
    priority: number;
    status: ArticleStatus;
    published_at: string;
    go_live_at: string;
};

/** What every section needs to read and change the draft. */
export type SectionProps = {
    draft: DraftData;
    update: <K extends keyof DraftData>(key: K, value: DraftData[K]) => void;
    errorFor: (key: string) => string | undefined;
};
