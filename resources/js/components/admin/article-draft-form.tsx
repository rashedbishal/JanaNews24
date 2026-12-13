import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, router } from '@inertiajs/react';
import type { JSONContent } from '@tiptap/core';
import { ExternalLink, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import ArticleController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticleController';
import SlugController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/SlugController';
import { ArticleEditor } from '@/components/editor/article-editor';
import { MediaImage } from '@/components/admin/media-image';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { StatusBadge } from '@/components/admin/status-badge';
import {
    MultiSelectField,
    SelectField,
    SwitchField,
    TextareaField,
    TextField,
} from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/articles';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';

type AuthorDraft = {
    contributor_id: number;
    contribution: string | null;
};

type LocationDraft = {
    division_id: string;
    district_id: string;
    upazila_id: string;
};

type AttachmentDraft = {
    media_id: number | null;
    external_video_id: number | null;
    order: number;
    caption_override: string | null;
    label?: string;
};

type DraftData = {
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
};

type DraftPayload = Omit<
    DraftData,
    | 'primary_category_id'
    | 'secondary_category_ids'
    | 'tag_ids'
    | 'attached_media'
    | 'locations'
> & {
    primary_category_id: number | null;
    secondary_category_ids: number[];
    tag_ids: number[];
    attached_media: {
        media_id: number | null;
        external_video_id: number | null;
        order: number;
        caption_override: string | null;
    }[];
    locations: {
        division_id: number;
        district_id: number | null;
        upazila_id: number | null;
    }[];
};

export type ArticleDraftFormProps = {
    defaults: DraftData;
    categories: { id: number; name: string; slug: string }[];
    tags: { id: number; name: string }[];
    contributors: { id: number; name: string; designation: string | null }[];
    divisions: { id: number; name: string }[];
    districts: { id: number; division_id: number; name: string }[];
    upazilas: { id: number; district_id: number; name: string }[];
    attachedMedia: AttachmentDraft[];
    featuredMedia: MediaPickerItem | null;
    status: ArticleStatus;
    isEditing: boolean;
    articleId?: number;
    autosaveUrl?: string;
    isPublishedEdit?: boolean;
    classificationPreviewUrl?: string;
    classificationUrl?: string;
};

type ErrorMap = Record<string, string>;
type ChangeType = 'minor' | 'material';
type ClassificationPreview = {
    flags: Record<string, boolean>;
    suggested_change_type: ChangeType;
};

function csrfToken(): string | undefined {
    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith('XSRF-TOKEN='));

    return cookie
        ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length))
        : undefined;
}

function parseErrors(value: unknown): ErrorMap {
    if (typeof value !== 'object' || value === null) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(value)
            .map(([key, message]) => [
                key,
                typeof message === 'string'
                    ? message
                    : Array.isArray(message) && typeof message[0] === 'string'
                      ? message[0]
                      : null,
            ])
            .filter((entry): entry is [string, string] => entry[1] !== null),
    );
}

function payloadFor(data: DraftData): DraftPayload {
    return {
        ...data,
        primary_category_id: data.primary_category_id
            ? Number(data.primary_category_id)
            : null,
        secondary_category_ids: data.secondary_category_ids.map(Number),
        tag_ids: data.tag_ids.map(Number),
        attached_media: data.attached_media.map(
            ({ media_id, external_video_id, order, caption_override }) => ({
                media_id,
                external_video_id,
                order,
                caption_override,
            }),
        ),
        locations: data.locations
            .filter((location) => location.division_id !== '')
            .map((location) => ({
                division_id: Number(location.division_id),
                district_id: location.district_id
                    ? Number(location.district_id)
                    : null,
                upazila_id: location.upazila_id
                    ? Number(location.upazila_id)
                    : null,
            })),
    };
}

export function ArticleDraftForm({
    defaults,
    categories,
    tags,
    contributors,
    divisions,
    districts,
    upazilas,
    attachedMedia,
    featuredMedia,
    status,
    isEditing,
    articleId,
    autosaveUrl,
    isPublishedEdit = false,
    classificationPreviewUrl,
    classificationUrl,
}: ArticleDraftFormProps) {
    const { t, formatDateTime } = useT();
    const [draft, setDraft] = useState<DraftData>(() => ({
        ...defaults,
        attached_media: defaults.attached_media.map((attachment) => ({
            ...attachment,
            label:
                attachment.label ??
                attachedMedia.find(
                    (item) =>
                        item.media_id === attachment.media_id &&
                        item.external_video_id === attachment.external_video_id,
                )?.label,
        })),
    }));
    const draftRef = useRef(draft);
    draftRef.current = draft;
    const [errors, setErrors] = useState<ErrorMap>({});
    const [processing, setProcessing] = useState(false);
    const dirtyRef = useRef(false);
    const [saveState, setSaveState] = useState<
        'saved' | 'saving' | 'unsaved' | 'error'
    >('saved');
    const [savedAt, setSavedAt] = useState<string | null>(null);
    const [featuredImage, setFeaturedImage] = useState<MediaPickerItem | null>(
        featuredMedia,
    );
    const [featuredPickerOpen, setFeaturedPickerOpen] = useState(false);
    const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false);
    const [navigationWarningOpen, setNavigationWarningOpen] = useState(false);
    const [classificationOpen, setClassificationOpen] = useState(false);
    const [classificationLoading, setClassificationLoading] = useState(false);
    const [classificationPreview, setClassificationPreview] =
        useState<ClassificationPreview | null>(null);
    const [changeType, setChangeType] = useState<ChangeType>('minor');
    const [classificationRemarks, setClassificationRemarks] = useState('');
    const pendingNavigation = useRef<(() => void) | null>(null);
    const allowNavigation = useRef(false);
    const autosaveInFlight = useRef(false);
    const manuallyEditedSlug = useRef(false);
    const previousTitle = useRef(defaults.title);
    const slugRequest = useRef<AbortController | null>(null);

    function update<K extends keyof DraftData>(
        key: K,
        value: DraftData[K],
    ): void {
        setDraft((current) => {
            const next = { ...current, [key]: value };
            draftRef.current = next;

            return next;
        });
        dirtyRef.current = true;
        setSaveState('unsaved');
    }

    function markSaved(snapshot: string, timestamp: string): void {
        if (JSON.stringify(draftRef.current) === snapshot) {
            dirtyRef.current = false;
            setSaveState('saved');
            setSavedAt(timestamp);
        } else {
            setSaveState('unsaved');
        }
    }

    async function autosave(): Promise<void> {
        if (
            !isEditing ||
            !autosaveUrl ||
            !dirtyRef.current ||
            autosaveInFlight.current
        ) {
            return;
        }

        autosaveInFlight.current = true;
        setSaveState('saving');
        setErrors({});
        const snapshot = JSON.stringify(draftRef.current);
        const requestData = payloadFor(draftRef.current);

        try {
            const token = csrfToken();
            const response = await fetch(autosaveUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...(token ? { 'X-XSRF-TOKEN': token } : {}),
                },
                body: JSON.stringify(requestData),
            });
            let result: unknown;

            try {
                result = await response.json();
            } catch {
                throw new Error(t('articles.message_83edf07161'));
            }

            if (!response.ok) {
                if (
                    typeof result === 'object' &&
                    result !== null &&
                    'errors' in result
                ) {
                    setErrors(parseErrors(result.errors));
                }

                throw new Error(t('articles.message_fb6f3eaa7b'));
            }

            if (
                typeof result !== 'object' ||
                result === null ||
                !('saved_at' in result) ||
                typeof result.saved_at !== 'string'
            ) {
                throw new Error(t('articles.message_038506c9e7'));
            }

            markSaved(snapshot, result.saved_at);
        } catch (cause) {
            const message =
                cause instanceof Error
                    ? cause.message
                    : t('articles.message_5d6f9f3df5');

            setSaveState('error');
            toast.error(message);
        } finally {
            autosaveInFlight.current = false;
        }
    }

    useEffect(() => {
        if (!isEditing) {
            return;
        }

        const interval = window.setInterval(() => {
            void autosave();
        }, 30_000);

        return () => window.clearInterval(interval);
    }, [isEditing, autosaveUrl]);

    useEffect(() => {
        function warnBeforeUnload(event: BeforeUnloadEvent): void {
            if (!dirtyRef.current) {
                return;
            }

            event.preventDefault();
            event.returnValue = '';
        }

        const removeBefore = router.on('before', (event) => {
            if (!dirtyRef.current || allowNavigation.current) {
                return;
            }

            event.preventDefault();
            const visit = event.detail.visit;
            pendingNavigation.current = () => {
                allowNavigation.current = true;
                router.visit(visit.url, visit);
            };
            setNavigationWarningOpen(true);
        });
        const removeFinish = router.on('finish', () => {
            allowNavigation.current = false;
        });

        window.addEventListener('beforeunload', warnBeforeUnload);

        return () => {
            removeBefore();
            removeFinish();
            window.removeEventListener('beforeunload', warnBeforeUnload);
            slugRequest.current?.abort();
        };
    }, []);

    useEffect(() => {
        if (draft.title === previousTitle.current) {
            return;
        }

        previousTitle.current = draft.title;

        if (manuallyEditedSlug.current) {
            return;
        }

        const title = draft.title.trim();

        if (title === '') {
            update('slug', '');

            return;
        }

        const abortController = new AbortController();
        slugRequest.current?.abort();
        slugRequest.current = abortController;
        const timeout = window.setTimeout(async () => {
            try {
                const token = csrfToken();
                const response = await fetch(
                    SlugController.transliterate.url(),
                    {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                            Accept: 'application/json',
                            'Content-Type': 'application/json',
                            ...(token ? { 'X-XSRF-TOKEN': token } : {}),
                        },
                        body: JSON.stringify({ title }),
                        signal: abortController.signal,
                    },
                );
                const result: unknown = await response.json();

                if (
                    !response.ok ||
                    typeof result !== 'object' ||
                    result === null ||
                    !('slug' in result) ||
                    typeof result.slug !== 'string'
                ) {
                    throw new Error(t('articles.message_816f45e8a7'));
                }

                if (
                    !manuallyEditedSlug.current &&
                    previousTitle.current === draftRef.current.title
                ) {
                    update('slug', result.slug);
                }
            } catch (cause) {
                if (
                    cause instanceof DOMException &&
                    cause.name === 'AbortError'
                ) {
                    return;
                }

                toast.error(
                    cause instanceof Error
                        ? cause.message
                        : t('articles.message_f2ba4337e4'),
                );
            }
        }, 300);

        return () => {
            window.clearTimeout(timeout);
            abortController.abort();
        };
    }, [draft.title]);

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        setProcessing(true);
        setErrors({});
        allowNavigation.current = true;
        const snapshot = JSON.stringify(draftRef.current);
        const data = payloadFor(draftRef.current);
        const options = {
            preserveScroll: true,
            onError: (nextErrors: Record<string, string>) => {
                setErrors(nextErrors);
            },
            onSuccess: () => {
                markSaved(snapshot, new Date().toISOString());
                toast.success(t('articles.message_66cbbfe6d8'));
            },
            onFinish: () => {
                setProcessing(false);
                allowNavigation.current = false;
            },
        };

        if (isEditing && articleId !== undefined) {
            router.put(
                ArticleController.update.url({ article: articleId }),
                data,
                options,
            );
        } else {
            router.post(ArticleController.store.url(), data, options);
        }
    }

    async function loadClassificationPreview(): Promise<void> {
        if (!classificationPreviewUrl) {
            return;
        }

        setClassificationLoading(true);
        try {
            const response = await fetch(classificationPreviewUrl, {
                credentials: 'same-origin',
                headers: { Accept: 'application/json' },
            });
            const result: unknown = await response.json();

            if (
                !response.ok ||
                typeof result !== 'object' ||
                result === null ||
                !('flags' in result) ||
                typeof result.flags !== 'object' ||
                result.flags === null ||
                !('suggested_change_type' in result) ||
                (result.suggested_change_type !== 'minor' &&
                    result.suggested_change_type !== 'material')
            ) {
                throw new Error(t('articles.message_7d68dc1655'));
            }

            const flags = Object.fromEntries(
                Object.entries(result.flags).filter(
                    (entry): entry is [string, boolean] =>
                        typeof entry[1] === 'boolean',
                ),
            );
            if (
                Object.keys(flags).length !== Object.keys(result.flags).length
            ) {
                throw new Error(t('articles.message_d0ebc03341'));
            }

            const preview: ClassificationPreview = {
                flags,
                suggested_change_type: result.suggested_change_type,
            };
            setClassificationPreview(preview);
            setChangeType(preview.suggested_change_type);
            setClassificationOpen(true);
        } catch (cause) {
            toast.error(
                cause instanceof Error
                    ? cause.message
                    : t('articles.message_7d68dc1655'),
            );
        } finally {
            setClassificationLoading(false);
        }
    }

    function finishPublishedEdit(): void {
        if (
            !articleId ||
            !classificationPreviewUrl ||
            !classificationUrl ||
            processing ||
            classificationLoading
        ) {
            return;
        }

        if (!dirtyRef.current) {
            void loadClassificationPreview();

            return;
        }

        setProcessing(true);
        setErrors({});
        const snapshot = JSON.stringify(draftRef.current);
        router.put(
            ArticleController.update.url({ article: articleId }),
            payloadFor(draftRef.current),
            {
                preserveScroll: true,
                onError: setErrors,
                onSuccess: () => {
                    markSaved(snapshot, new Date().toISOString());
                    void loadClassificationPreview();
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    function submitClassification(): void {
        if (
            !articleId ||
            !classificationUrl ||
            classificationRemarks.trim() === ''
        ) {
            return;
        }

        setProcessing(true);
        setErrors({});
        router.post(
            classificationUrl,
            { change_type: changeType, remarks: classificationRemarks },
            {
                preserveScroll: true,
                onError: setErrors,
                onSuccess: () =>
                    toast.success(t('articles.message_4898619b5b')),
                onFinish: () => setProcessing(false),
            },
        );
    }

    function handleTitleChange(value: string): void {
        update('title', value);
    }

    function selectFeaturedImage(
        selection: MediaPickerItem | MediaPickerItem[],
    ): void {
        const image = Array.isArray(selection) ? selection[0] : selection;

        if (!image) {
            return;
        }

        setFeaturedImage(image);
        update('featured_media_id', image.id);
        setFeaturedPickerOpen(false);
    }

    function selectAttachments(
        selection: MediaPickerItem | MediaPickerItem[],
    ): void {
        const selected = Array.isArray(selection) ? selection : [selection];
        const existing = new Set(
            draftRef.current.attached_media.map((item) =>
                item.media_id !== null
                    ? `media:${item.media_id}`
                    : `video:${item.external_video_id}`,
            ),
        );
        const additions = selected
            .filter((item) => !existing.has(`media:${item.id}`))
            .map((item, index): AttachmentDraft => ({
                media_id: item.id,
                external_video_id: null,
                order: draftRef.current.attached_media.length + index,
                caption_override: null,
                label: item.original_name,
            }));

        if (additions.length > 0) {
            update('attached_media', [
                ...draftRef.current.attached_media,
                ...additions,
            ]);
        }

        setAttachmentPickerOpen(false);
    }

    function toggleAuthor(contributorId: number, checked: boolean): void {
        const authors = checked
            ? [
                  ...draft.authors,
                  { contributor_id: contributorId, contribution: null },
              ]
            : draft.authors.filter(
                  (author) => author.contributor_id !== contributorId,
              );

        update('authors', authors);
    }

    function updateLocation(index: number, next: LocationDraft): void {
        update(
            'locations',
            draft.locations.map((location, locationIndex) =>
                locationIndex === index ? next : location,
            ),
        );
    }

    function errorFor(key: string): string | undefined {
        return (
            errors[key] ??
            Object.entries(errors).find(([name]) =>
                name.startsWith(`${key}.`),
            )?.[1]
        );
    }

    const secondaryCategoryOptions = categories
        .filter((category) => String(category.id) !== draft.primary_category_id)
        .map((category) => ({
            value: String(category.id),
            label: category.name,
        }));
    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader
                title={
                    isEditing
                        ? t('articles.message_1ca3260918')
                        : t('articles.message_fee0dbeabd')
                }
                breadcrumbs={[
                    {
                        title: t('articles.message_37452fe790'),
                        href: index().url,
                    },
                    {
                        title: isEditing
                            ? t('articles.message_fa1e9b831b')
                            : t('articles.message_fee0dbeabd'),
                    },
                ]}
                actions={
                    <div className="flex items-center gap-2">
                        {isEditing && (
                            <StatusBadge kind="article" status={status} />
                        )}
                        {isEditing && articleId !== undefined && (
                            <Button variant="outline" asChild>
                                <Link
                                    href={ArticleController.show.url({
                                        article: articleId,
                                    })}
                                >
                                    <ExternalLink className="mr-2 size-4" />
                                    {t('articles.message_eee689c7bc')}
                                </Link>
                            </Button>
                        )}
                    </div>
                }
            />

            <form
                onSubmit={handleSubmit}
                onBlurCapture={() => {
                    if (isEditing) {
                        window.setTimeout(() => void autosave(), 0);
                    }
                }}
                className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
            >
                <main className="space-y-5">
                    <section className="space-y-4 rounded-lg border p-5">
                        <TextField
                            id="title"
                            name="title"
                            label={t('articles.message_1e3475191c')}
                            required
                            maxLength={500}
                            value={draft.title}
                            onChange={(event) =>
                                handleTitleChange(event.currentTarget.value)
                            }
                            error={errorFor('title')}
                        />
                        <TextField
                            id="subtitle"
                            name="subtitle"
                            label={t('articles.message_3b8b2eef1d')}
                            maxLength={500}
                            value={draft.subtitle}
                            onChange={(event) =>
                                update('subtitle', event.currentTarget.value)
                            }
                            error={errorFor('subtitle')}
                        />
                        <TextareaField
                            id="summary"
                            name="summary"
                            label={t('articles.message_8f9e94e566')}
                            rows={3}
                            maxLength={1000}
                            value={draft.summary}
                            onChange={(event) =>
                                update('summary', event.currentTarget.value)
                            }
                            error={errorFor('summary')}
                        />
                    </section>

                    <section className="space-y-3 rounded-lg border p-5">
                        <div>
                            <h2 className="font-semibold">
                                {t('articles.message_67202d8bcd')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {t('articles.message_dbc6d6c710')}
                            </p>
                        </div>
                        <ArticleEditor
                            value={draft.body}
                            onChange={(body) => update('body', body)}
                            error={errorFor('body')}
                        />
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <h2 className="font-semibold">
                            {t('articles.message_10d7e1e827')}
                        </h2>
                        <TextField
                            id="meta_title"
                            name="meta_title"
                            label={t('articles.message_648abe003b')}
                            maxLength={255}
                            value={draft.meta_title}
                            onChange={(event) =>
                                update('meta_title', event.currentTarget.value)
                            }
                            error={errorFor('meta_title')}
                        />
                        <TextareaField
                            id="meta_description"
                            name="meta_description"
                            label={t('articles.message_3ef2bcd9f7')}
                            rows={2}
                            maxLength={500}
                            value={draft.meta_description}
                            onChange={(event) =>
                                update(
                                    'meta_description',
                                    event.currentTarget.value,
                                )
                            }
                            error={errorFor('meta_description')}
                        />
                        <TextField
                            id="canonical_url"
                            name="canonical_url"
                            label={t('articles.message_80b5fe56b9')}
                            type="url"
                            maxLength={500}
                            value={draft.canonical_url}
                            onChange={(event) =>
                                update(
                                    'canonical_url',
                                    event.currentTarget.value,
                                )
                            }
                            error={errorFor('canonical_url')}
                        />
                        <div className="rounded-md border bg-muted/30 p-3">
                            <p className="truncate text-sm text-emerald-700">
                                jananews24.com/
                                {draft.slug || t('articles.message_89f51623e7')}
                            </p>
                            <p className="mt-1 line-clamp-1 font-medium">
                                {draft.meta_title ||
                                    draft.title ||
                                    t('articles.message_1e3475191c')}
                            </p>
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                {draft.meta_description ||
                                    draft.summary ||
                                    t('articles.message_3d2afaf653')}
                            </p>
                        </div>
                    </section>
                </main>

                <aside className="space-y-5">
                    <section className="space-y-4 rounded-lg border p-5">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="font-semibold">
                                {t('articles.message_36cd44a161')}
                            </h2>
                            <StatusBadge kind="article" status={status} />
                        </div>
                        <p
                            aria-live="polite"
                            className="text-sm text-muted-foreground"
                        >
                            {saveState === 'saving' &&
                                t('articles.message_aad59490b0')}
                            {saveState === 'unsaved' &&
                                t('articles.message_ec9223c9f4')}
                            {saveState === 'error' &&
                                t('articles.message_6101faa8d8')}
                            {saveState === 'saved' &&
                                (savedAt
                                    ? t('articles.message_62409cd0d9', {
                                          p0: formatDateTime(savedAt),
                                      })
                                    : t('articles.message_f0d2eceb40'))}
                        </p>
                        {errors.article && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errors.article}
                            </p>
                        )}
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={processing}
                        >
                            {processing
                                ? t('articles.message_aad59490b0')
                                : isEditing
                                  ? t('articles.message_19bc210bbb')
                                  : t('articles.message_5f7448ee38')}
                        </Button>
                        {isPublishedEdit && (
                            <Button
                                type="button"
                                variant="secondary"
                                className="w-full"
                                disabled={processing || classificationLoading}
                                onClick={finishPublishedEdit}
                            >
                                {classificationLoading
                                    ? t('articles.message_f8ab42b395')
                                    : t('articles.message_6d6a80a0be')}
                            </Button>
                        )}
                        <SwitchField
                            id="allow_comments"
                            name="allow_comments"
                            label={t('articles.message_017aa00995')}
                            checked={draft.allow_comments}
                            onChange={(event) =>
                                update(
                                    'allow_comments',
                                    event.currentTarget.checked,
                                )
                            }
                        />
                        <TextField
                            id="priority"
                            name="priority"
                            label={t('articles.message_26f21ca3d9')}
                            type="number"
                            min={0}
                            max={255}
                            value={String(draft.priority)}
                            onChange={(event) =>
                                update(
                                    'priority',
                                    Number(event.currentTarget.value),
                                )
                            }
                            error={errorFor('priority')}
                        />
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <h2 className="font-semibold">
                            {t('articles.message_18c3cfc1b5')}
                        </h2>
                        <SelectField
                            id="primary_category_id"
                            name="primary_category_id"
                            label={t('articles.message_4f893a735f')}
                            required
                            value={draft.primary_category_id}
                            options={categories.map((category) => ({
                                value: String(category.id),
                                label: category.name,
                            }))}
                            onChange={(event) =>
                                update(
                                    'primary_category_id',
                                    event.currentTarget.value,
                                )
                            }
                            error={errorFor('primary_category_id')}
                        />
                        <MultiSelectField
                            id="secondary_category_ids"
                            name="secondary_category_ids"
                            label={t('articles.message_f354bcdd68')}
                            value={draft.secondary_category_ids}
                            options={secondaryCategoryOptions}
                            onChange={(event) =>
                                update(
                                    'secondary_category_ids',
                                    Array.from(
                                        event.currentTarget.selectedOptions,
                                        (option) => option.value,
                                    ),
                                )
                            }
                            error={errorFor('secondary_category_ids')}
                        />
                        <MultiSelectField
                            id="tag_ids"
                            name="tag_ids"
                            label={t('articles.message_ec68846ba3')}
                            value={draft.tag_ids}
                            options={tags.map((tag) => ({
                                value: String(tag.id),
                                label: tag.name,
                            }))}
                            onChange={(event) =>
                                update(
                                    'tag_ids',
                                    Array.from(
                                        event.currentTarget.selectedOptions,
                                        (option) => option.value,
                                    ),
                                )
                            }
                            error={errorFor('tag_ids')}
                        />
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <h2 className="font-semibold">
                            {t('articles.message_66400fd751')}
                        </h2>
                        <div className="max-h-60 space-y-2 overflow-auto">
                            {contributors.map((contributor) => {
                                const authorIndex = draft.authors.findIndex(
                                    (author) =>
                                        author.contributor_id ===
                                        contributor.id,
                                );

                                return (
                                    <Label
                                        key={contributor.id}
                                        className="flex items-start gap-2 font-normal"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={authorIndex >= 0}
                                            onChange={(event) =>
                                                toggleAuthor(
                                                    contributor.id,
                                                    event.currentTarget.checked,
                                                )
                                            }
                                            className="mt-1"
                                        />
                                        <span>
                                            {authorIndex >= 0
                                                ? `${authorIndex + 1}. `
                                                : ''}
                                            {contributor.name}
                                            {contributor.designation
                                                ? ` · ${contributor.designation}`
                                                : ''}
                                        </span>
                                    </Label>
                                );
                            })}
                        </div>
                        {errorFor('authors') && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errorFor('authors')}
                            </p>
                        )}
                    </section>

                    <section className="space-y-3 rounded-lg border p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold">
                                {t('articles.message_ea5e3e58e8')}
                            </h2>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setFeaturedPickerOpen(true)}
                            >
                                <ImagePlus className="mr-2 size-4" />
                                {t('articles.message_c47ce7f3f4')}
                            </Button>
                        </div>
                        {featuredImage ? (
                            <MediaImage
                                src={featuredImage.url}
                                variants={featuredImage.variants}
                                alt={
                                    featuredImage.alt ??
                                    featuredImage.original_name
                                }
                                className="max-h-48 w-full rounded-md object-contain"
                            />
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {t('articles.message_a5a68714ae')}
                            </p>
                        )}
                        {featuredImage && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setFeaturedImage(null);
                                    update('featured_media_id', null);
                                }}
                            >
                                {t('articles.message_b69c5a0faf')}
                            </Button>
                        )}
                        <TextField
                            id="featured_image_caption"
                            name="featured_image_caption"
                            label={t('articles.message_fce9270e32')}
                            maxLength={500}
                            value={draft.featured_image_caption}
                            onChange={(event) =>
                                update(
                                    'featured_image_caption',
                                    event.currentTarget.value,
                                )
                            }
                            error={errorFor('featured_image_caption')}
                        />
                        <TextField
                            id="featured_image_credit"
                            name="featured_image_credit"
                            label={t('articles.message_4b1f51bc1f')}
                            maxLength={255}
                            value={draft.featured_image_credit}
                            onChange={(event) =>
                                update(
                                    'featured_image_credit',
                                    event.currentTarget.value,
                                )
                            }
                            error={errorFor('featured_image_credit')}
                        />
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold">
                                {t('articles.message_ea2c212603')}
                            </h2>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setAttachmentPickerOpen(true)}
                            >
                                <Plus className="mr-2 size-4" />
                                {t('articles.message_f749a0177c')}
                            </Button>
                        </div>
                        {draft.attached_media.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                {t('articles.message_fcb87e4ab6')}
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {draft.attached_media.map(
                                    (attachment, attachmentIndex) => (
                                        <li
                                            key={`${attachment.media_id ?? 'video'}-${attachment.external_video_id ?? attachmentIndex}`}
                                            className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm"
                                        >
                                            <span className="truncate">
                                                {attachment.label ??
                                                    t(
                                                        'articles.message_57c36a280a',
                                                        {
                                                            p0:
                                                                attachment.media_id ??
                                                                String(
                                                                    attachment.external_video_id,
                                                                ),
                                                        },
                                                    )}
                                            </span>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                aria-label={t(
                                                    'articles.message_f09b16032a',
                                                )}
                                                onClick={() =>
                                                    update(
                                                        'attached_media',
                                                        draft.attached_media
                                                            .filter(
                                                                (_, index) =>
                                                                    index !==
                                                                    attachmentIndex,
                                                            )
                                                            .map(
                                                                (
                                                                    item,
                                                                    index,
                                                                ) => ({
                                                                    ...item,
                                                                    order: index,
                                                                }),
                                                            ),
                                                    )
                                                }
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </li>
                                    ),
                                )}
                            </ul>
                        )}
                        {errorFor('attached_media') && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errorFor('attached_media')}
                            </p>
                        )}
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold">
                                {t('articles.message_3aca3dabe4')}
                            </h2>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    update('locations', [
                                        ...draft.locations,
                                        {
                                            division_id: '',
                                            district_id: '',
                                            upazila_id: '',
                                        },
                                    ])
                                }
                            >
                                <Plus className="mr-2 size-4" />
                                {t('articles.message_f749a0177c')}
                            </Button>
                        </div>
                        {draft.locations.map((location, locationIndex) => {
                            const districtOptions = districts.filter(
                                (district) =>
                                    String(district.division_id) ===
                                    location.division_id,
                            );
                            const upazilaOptions = upazilas.filter(
                                (upazila) =>
                                    String(upazila.district_id) ===
                                    location.district_id,
                            );

                            return (
                                <div
                                    key={locationIndex}
                                    className="space-y-3 rounded-md border p-3"
                                >
                                    <SelectField
                                        id={`division-${locationIndex}`}
                                        name={`locations[${locationIndex}][division_id]`}
                                        label={t('articles.message_bd5f1e7928')}
                                        value={location.division_id}
                                        options={divisions.map((division) => ({
                                            value: String(division.id),
                                            label: division.name,
                                        }))}
                                        onChange={(event) =>
                                            updateLocation(locationIndex, {
                                                division_id:
                                                    event.currentTarget.value,
                                                district_id: '',
                                                upazila_id: '',
                                            })
                                        }
                                        error={
                                            errors[
                                                `locations.${locationIndex}.division_id`
                                            ]
                                        }
                                    />
                                    <SelectField
                                        id={`district-${locationIndex}`}
                                        name={`locations[${locationIndex}][district_id]`}
                                        label={t('articles.message_3d7e903453')}
                                        value={location.district_id}
                                        options={districtOptions.map(
                                            (district) => ({
                                                value: String(district.id),
                                                label: district.name,
                                            }),
                                        )}
                                        onChange={(event) =>
                                            updateLocation(locationIndex, {
                                                ...location,
                                                district_id:
                                                    event.currentTarget.value,
                                                upazila_id: '',
                                            })
                                        }
                                        error={
                                            errors[
                                                `locations.${locationIndex}.district_id`
                                            ]
                                        }
                                    />
                                    <SelectField
                                        id={`upazila-${locationIndex}`}
                                        name={`locations[${locationIndex}][upazila_id]`}
                                        label={t('articles.message_5dbb7579d9')}
                                        value={location.upazila_id}
                                        options={upazilaOptions.map(
                                            (upazila) => ({
                                                value: String(upazila.id),
                                                label: upazila.name,
                                            }),
                                        )}
                                        onChange={(event) =>
                                            updateLocation(locationIndex, {
                                                ...location,
                                                upazila_id:
                                                    event.currentTarget.value,
                                            })
                                        }
                                        error={
                                            errors[
                                                `locations.${locationIndex}.upazila_id`
                                            ]
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            update(
                                                'locations',
                                                draft.locations.filter(
                                                    (_, index) =>
                                                        index !== locationIndex,
                                                ),
                                            )
                                        }
                                    >
                                        {t('articles.message_366022ff93')}
                                    </Button>
                                </div>
                            );
                        })}
                        {errorFor('locations') && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errorFor('locations')}
                            </p>
                        )}
                    </section>

                    <section className="space-y-4 rounded-lg border p-5">
                        <h2 className="font-semibold">
                            {t('articles.message_c807d572f9')}
                        </h2>
                        <SwitchField
                            id="is_sponsored"
                            name="is_sponsored"
                            label={t('articles.message_acc74b4b06')}
                            checked={draft.is_sponsored}
                            onChange={(event) =>
                                update(
                                    'is_sponsored',
                                    event.currentTarget.checked,
                                )
                            }
                        />
                        {draft.is_sponsored && (
                            <TextField
                                id="sponsor_name"
                                name="sponsor_name"
                                label={t('articles.message_5307daef96')}
                                required
                                maxLength={150}
                                value={draft.sponsor_name}
                                onChange={(event) =>
                                    update(
                                        'sponsor_name',
                                        event.currentTarget.value,
                                    )
                                }
                                error={errorFor('sponsor_name')}
                            />
                        )}
                    </section>
                </aside>
            </form>

            <MediaPicker
                open={featuredPickerOpen}
                onOpenChange={setFeaturedPickerOpen}
                type="image"
                onSelect={selectFeaturedImage}
            />
            <MediaPicker
                open={attachmentPickerOpen}
                onOpenChange={setAttachmentPickerOpen}
                multiple
                onSelect={selectAttachments}
            />

            <Dialog
                open={navigationWarningOpen}
                onOpenChange={setNavigationWarningOpen}
            >
                <DialogContent role="alertdialog">
                    <DialogHeader>
                        <DialogTitle>
                            {t('articles.message_87d2a2b690')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('articles.message_44ae637515')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                pendingNavigation.current = null;
                                setNavigationWarningOpen(false);
                            }}
                        >
                            {t('articles.message_c8ed031cf9')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => {
                                const continueNavigation =
                                    pendingNavigation.current;
                                pendingNavigation.current = null;
                                setNavigationWarningOpen(false);
                                continueNavigation?.();
                            }}
                        >
                            {t('articles.message_eb50ce57b4')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog
                open={classificationOpen}
                onOpenChange={setClassificationOpen}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {t('articles.message_0bb2e846a5')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('articles.message_3fb6f2b734')}
                        </DialogDescription>
                    </DialogHeader>
                    {classificationPreview && (
                        <div className="space-y-3">
                            <ul className="list-disc space-y-1 pl-5 text-sm">
                                {Object.entries(
                                    classificationPreview.flags,
                                ).map(([key, flagged]) => (
                                    <li key={key}>
                                        {key === 'headline_changed'
                                            ? t('articles.message_c0525dfe49')
                                            : key === 'primary_category_changed'
                                              ? t('articles.message_c86ddd45c6')
                                              : t(
                                                    'articles.message_0c53c4e3d6',
                                                )}
                                        :{' '}
                                        {flagged
                                            ? t('articles.message_1430591de8')
                                            : t('articles.message_a5211d609d')}
                                    </li>
                                ))}
                            </ul>
                            <SelectField
                                id="change_type"
                                name="change_type"
                                label={t('articles.message_d8cb64c16c')}
                                value={changeType}
                                onChange={(event) =>
                                    setChangeType(
                                        event.currentTarget.value as ChangeType,
                                    )
                                }
                                options={[
                                    {
                                        value: 'minor',
                                        label: t('articles.message_08ac238742'),
                                    },
                                    {
                                        value: 'material',
                                        label: t('articles.message_65241a09d7'),
                                    },
                                ]}
                                error={errors.change_type}
                                required
                            />
                            <TextareaField
                                id="classification_remarks"
                                name="remarks"
                                label={t('articles.message_d0b5b0453f')}
                                value={classificationRemarks}
                                onChange={(event) =>
                                    setClassificationRemarks(
                                        event.currentTarget.value,
                                    )
                                }
                                error={errors.remarks}
                                maxLength={2000}
                                rows={3}
                                required
                            />
                            {errors.article && (
                                <p
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {errors.article}
                                </p>
                            )}
                        </div>
                    )}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setClassificationOpen(false)}
                            disabled={processing}
                        >
                            {t('articles.message_b48d34b6e2')}
                        </Button>
                        <Button
                            type="button"
                            onClick={submitClassification}
                            disabled={
                                processing ||
                                classificationRemarks.trim() === ''
                            }
                        >
                            {processing
                                ? t('articles.message_10ac6ae9b4')
                                : t('articles.message_c83a2a50d0')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
