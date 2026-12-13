import { router, usePage } from '@inertiajs/react';
import { update as updateAdminLocale } from '@/routes/admin/locale';
import {
    formatDate as formatBanglaDate,
    formatTime as formatBanglaTime,
    toBanglaDigits,
} from '@/lib/bangla';
import { bn } from './bn';
import { en, type TranslationKey } from './en';

export type { TranslationKey } from './en';
export type Locale = 'bn' | 'en';
export type TranslationParams = Record<string, string | number>;

const translations: Record<Locale, Record<TranslationKey, string>> = { bn, en };
const roleTranslationKeys = {
    super_admin: 'roles.super_admin',
    admin: 'roles.admin',
    editor_in_chief: 'roles.editor_in_chief',
    managing_editor: 'roles.managing_editor',
    news_editor: 'roles.news_editor',
    sub_editor: 'roles.sub_editor',
    reporter: 'roles.reporter',
    photographer: 'roles.photographer',
    video_editor: 'roles.video_editor',
    ad_manager: 'roles.ad_manager',
} as const satisfies Record<string, TranslationKey>;

const permissionTranslationKeys = {
    'articles.create': 'permissions.articles_create',
    'articles.edit_own': 'permissions.articles_edit_own',
    'articles.edit_any': 'permissions.articles_edit_any',
    'articles.submit': 'permissions.articles_submit',
    'articles.claim': 'permissions.articles_claim',
    'articles.review': 'permissions.articles_review',
    'articles.approve': 'permissions.articles_approve',
    'articles.publish': 'permissions.articles_publish',
    'articles.edit_published': 'permissions.articles_edit_published',
    'articles.classify_override': 'permissions.articles_classify_override',
    'articles.reassign': 'permissions.articles_reassign',
    'articles.archive': 'permissions.articles_archive',
    'articles.correct': 'permissions.articles_correct',
    'media.upload': 'permissions.media_upload',
    'media.delete': 'permissions.media_delete',
    'media.manage_own': 'permissions.media_manage_own',
    'categories.manage': 'permissions.categories_manage',
    'tags.manage': 'permissions.tags_manage',
    'contributors.manage': 'permissions.contributors_manage',
    'homepage.manage': 'permissions.homepage_manage',
    'breaking_news.manage': 'permissions.breaking_news_manage',
    'comments.moderate': 'permissions.comments_moderate',
    'analytics.view': 'permissions.analytics_view',
    'audit_logs.view': 'permissions.audit_logs_view',
    'users.manage': 'permissions.users_manage',
    'roles.manage': 'permissions.roles_manage',
    'settings.manage': 'permissions.settings_manage',
    'galleries.manage': 'permissions.galleries_manage',
    'videos.manage': 'permissions.videos_manage',
    'advertisements.manage': 'permissions.advertisements_manage',
    'notice_strips.manage': 'permissions.notice_strips_manage',
} as const satisfies Record<string, TranslationKey>;

function mappedTranslationKey(
    mapping: Record<string, TranslationKey>,
    name: string,
): TranslationKey | undefined {
    return Object.hasOwn(mapping, name)
        ? mapping[name as keyof typeof mapping]
        : undefined;
}

function interpolate(message: string, params: TranslationParams = {}): string {
    return message.replace(
        /\{([a-zA-Z0-9_]+)\}/g,
        (placeholder, key: string) => {
            const value = params[key];

            return value === undefined ? placeholder : String(value);
        },
    );
}

export function t(
    key: TranslationKey,
    params: TranslationParams = {},
    locale: Locale = 'bn',
): string {
    return interpolate(translations[locale][key], params);
}

function formatEnglishDate(value: Date | string): string {
    const date = value instanceof Date ? value : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function formatEnglishTime(value: Date | string): string {
    const date = value instanceof Date ? value : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new RangeError(`Invalid date value: ${String(value)}`);
    }

    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).format(date);
}

export function useT() {
    const locale = usePage().props.adminLocale ?? 'bn';
    const translate = (key: TranslationKey, params?: TranslationParams) =>
        t(key, params, locale);
    const setLocale = (nextLocale: Locale) => {
        router.patch(
            updateAdminLocale(),
            { locale: nextLocale },
            { preserveScroll: true, preserveState: true },
        );
    };

    return {
        t: translate,
        roleLabel: (name: string, fallback = name) => {
            const key = mappedTranslationKey(roleTranslationKeys, name);

            return key ? translate(key) : fallback;
        },
        permissionLabel: (name: string, fallback = name) => {
            const key = mappedTranslationKey(permissionTranslationKeys, name);

            return key ? translate(key) : fallback;
        },
        locale,
        setLocale,
        formatDate: (value: Date | string) =>
            locale === 'bn'
                ? formatBanglaDate(value)
                : formatEnglishDate(value),
        formatTime: (value: Date | string) =>
            locale === 'bn'
                ? formatBanglaTime(value)
                : formatEnglishTime(value),
        formatDateTime: (value: Date | string) =>
            locale === 'bn'
                ? `${formatBanglaDate(value)} ${formatBanglaTime(value)}`
                : `${formatEnglishDate(value)}, ${formatEnglishTime(value)}`,
        formatNumber: (value: number, options?: Intl.NumberFormatOptions) => {
            if (!Number.isFinite(value)) {
                throw new RangeError('Number value must be finite.');
            }

            const formatted = new Intl.NumberFormat(
                locale === 'bn' ? 'en-IN' : 'en-US',
                { ...options, numberingSystem: 'latn' },
            ).format(value);

            return locale === 'bn' ? toBanglaDigits(formatted) : formatted;
        },
    };
}
