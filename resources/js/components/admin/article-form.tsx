import { csrfToken } from '@/lib/csrf';
import { normalizeAuthors } from '@/components/admin/article-sections/normalize-authors';
import { SeoSection } from '@/components/admin/article-sections/seo-section';
import { PublicationSection } from '@/components/admin/article-sections/publication-section';
import { TaxonomySection } from '@/components/admin/article-sections/taxonomy-section';
import { BylineSection } from '@/components/admin/article-sections/byline-section';
import { FeaturedImageSection } from '@/components/admin/article-sections/featured-image-section';
import { AttachmentsSection } from '@/components/admin/article-sections/attachments-section';
import { LocationsSection } from '@/components/admin/article-sections/locations-section';
import { SponsorshipSection } from '@/components/admin/article-sections/sponsorship-section';
import type {
    AttachmentDraft,
    DraftData,
} from '@/components/admin/article-sections/types';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, router } from '@inertiajs/react';
import type { JSONContent } from '@tiptap/core';
import { ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import DirectArticleController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/DirectArticleController';
import SlugController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/SlugController';
import { ArticleEditor } from '@/components/editor/article-editor';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { StatusBadge } from '@/components/admin/status-badge';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { TextareaField, TextField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { index, show as showArticle } from '@/routes/admin/articles';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';
import {
    serializeSnapshot,
    snapshotsDiffer,
    useUnsavedChangesGuard,
} from '@/hooks/use-unsaved-changes-guard';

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

export type ArticleFormProps = {
    defaults: Omit<DraftData, 'status' | 'published_at' | 'go_live_at'> &
        Partial<Pick<DraftData, 'status' | 'published_at' | 'go_live_at'>>;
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
};

type ErrorMap = Record<string, string>;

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

export function ArticleForm({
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
}: ArticleFormProps) {
    const { t, formatDateTime } = useT();
    const [draft, setDraft] = useState<DraftData>(() => {
        const initialStatus =
            defaults.status === 'archived'
                ? 'published'
                : (defaults.status ?? status);

        return {
            ...defaults,
            status: initialStatus,
            published_at: defaults.published_at ?? '',
            go_live_at: defaults.go_live_at ?? '',
            authors: normalizeAuthors(defaults.authors),
            attached_media: defaults.attached_media.map((attachment) => ({
                ...attachment,
                label:
                    attachment.label ??
                    attachedMedia.find(
                        (item) =>
                            item.media_id === attachment.media_id &&
                            item.external_video_id ===
                                attachment.external_video_id,
                    )?.label,
            })),
        };
    });
    const draftRef = useRef(draft);
    draftRef.current = draft;
    const savedPayload = useRef(payloadFor(draft));
    const savedSnapshot = useRef(serializeSnapshot(savedPayload.current));
    const initialBodyNormalized = useRef(false);
    const [errors, setErrors] = useState<ErrorMap>({});
    const [processing, setProcessing] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [saveState, setSaveState] = useState<'saved' | 'unsaved' | 'error'>(
        'saved',
    );
    const [savedAt, setSavedAt] = useState<string | null>(null);
    const [featuredImage, setFeaturedImage] = useState<MediaPickerItem | null>(
        featuredMedia,
    );
    const [featuredPickerOpen, setFeaturedPickerOpen] = useState(false);
    const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false);
    const [attachmentPickerType, setAttachmentPickerType] = useState<
        'image' | 'video'
    >('image');
    const manuallyEditedSlug = useRef(false);
    const previousTitle = useRef(defaults.title);
    const slugRequest = useRef<AbortController | null>(null);
    // The title the current slug was made from, to tell when it is out of date.
    const slugTitle = useRef(defaults.title.trim());
    const { isDialogOpen, handleOpenChange, leaveWithoutSaving } =
        useUnsavedChangesGuard(isDirty, !processing);

    function update<K extends keyof DraftData>(
        key: K,
        value: DraftData[K],
    ): void {
        const next = { ...draftRef.current, [key]: value };
        draftRef.current = next;
        setDraft(next);

        const isNextDirty = snapshotsDiffer(
            serializeSnapshot(payloadFor(next)),
            savedSnapshot.current,
        );
        setIsDirty(isNextDirty);
        setSaveState(isNextDirty ? 'unsaved' : 'saved');
    }

    async function fetchSlug(
        title: string,
        signal?: AbortSignal,
    ): Promise<string> {
        const token = csrfToken();
        const response = await fetch(SlugController.transliterate.url(), {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...(token ? { 'X-XSRF-TOKEN': token } : {}),
            },
            body: JSON.stringify({ title }),
            signal,
        });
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

        return result.slug;
    }

    function normalizeInitialBody(body: JSONContent): void {
        if (initialBodyNormalized.current) {
            return;
        }

        initialBodyNormalized.current = true;
        const next = { ...draftRef.current, body };
        draftRef.current = next;
        setDraft(next);

        savedPayload.current = { ...savedPayload.current, body };
        savedSnapshot.current = serializeSnapshot(savedPayload.current);

        const isCurrentDraftDirty = snapshotsDiffer(
            serializeSnapshot(payloadFor(next)),
            savedSnapshot.current,
        );
        setIsDirty(isCurrentDraftDirty);
        setSaveState(isCurrentDraftDirty ? 'unsaved' : 'saved');
    }

    function markSaved(snapshot: DraftPayload, timestamp: string): void {
        savedPayload.current = snapshot;
        savedSnapshot.current = serializeSnapshot(snapshot);
        const isCurrentDraftDirty = snapshotsDiffer(
            serializeSnapshot(payloadFor(draftRef.current)),
            savedSnapshot.current,
        );
        setIsDirty(isCurrentDraftDirty);
        setSaveState(isCurrentDraftDirty ? 'unsaved' : 'saved');
        setSavedAt(timestamp);
    }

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
                const slug = await fetchSlug(title, abortController.signal);

                if (
                    !manuallyEditedSlug.current &&
                    previousTitle.current === draftRef.current.title
                ) {
                    slugTitle.current = title;
                    update('slug', slug);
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

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();
        setProcessing(true);
        setErrors({});

        // The slug is generated a moment after the title changes. Saving before
        // that request returns would post an empty or stale slug (the server
        // rejects an empty one, and a stale one can collide with another
        // article), so make sure it matches the title first.
        const current = draftRef.current;

        const currentTitle = current.title.trim();

        if (
            !manuallyEditedSlug.current &&
            currentTitle !== '' &&
            (current.slug.trim() === '' || slugTitle.current !== currentTitle)
        ) {
            slugRequest.current?.abort();

            try {
                const slug = await fetchSlug(currentTitle);
                slugTitle.current = currentTitle;
                update('slug', slug);
            } catch (cause) {
                toast.error(
                    cause instanceof Error
                        ? cause.message
                        : t('articles.message_f2ba4337e4'),
                );
                setProcessing(false);

                return;
            }
        }

        const data = payloadFor(draftRef.current);
        const options = {
            preserveScroll: true,
            onError: (nextErrors: Record<string, string>) => {
                setErrors(nextErrors);
                setSaveState('error');
            },
            onSuccess: () => {
                // The server's flash message confirms the save; a second toast
                // here would announce it twice.
                markSaved(data, new Date().toISOString());
            },
            onFinish: () => {
                setProcessing(false);
            },
        };

        if (isEditing && articleId !== undefined) {
            if (status === 'archived') {
                router.post(
                    DirectArticleController.repost.url({ article: articleId }),
                    data,
                    options,
                );
            } else {
                router.put(
                    DirectArticleController.update.url({ article: articleId }),
                    data,
                    options,
                );
            }
        } else {
            router.post(DirectArticleController.store.url(), data, options);
        }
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

    // The address (slug) is made from the title and has no field of its own, so
    // its server error is shown on the title, where the writer can fix it.
    const slugError = errors.slug
        ? draft.slug === ''
            ? t('articles.slug.empty')
            : t('articles.slug.taken')
        : undefined;

    function errorFor(key: string): string | undefined {
        return (
            errors[key] ??
            Object.entries(errors).find(([name]) =>
                name.startsWith(`${key}.`),
            )?.[1]
        );
    }

    const saveControls = (
        <>
            <p aria-live="polite" className="text-sm text-muted-foreground">
                {saveState === 'unsaved' && t('articles.message_ec9223c9f4')}
                {saveState === 'error' && t('articles.message_6101faa8d8')}
                {saveState === 'saved' &&
                    (savedAt
                        ? t('articles.direct.savedAt', {
                              p0: formatDateTime(savedAt),
                          })
                        : isEditing && t('articles.message_f0d2eceb40'))}
            </p>
            {errors.article && (
                <p role="alert" className="text-sm text-destructive">
                    {errors.article}
                </p>
            )}
            <Button type="submit" className="w-full" disabled={processing}>
                {processing
                    ? t('articles.message_aad59490b0')
                    : isEditing && status === 'archived'
                      ? t('articles.direct.repost')
                      : t('articles.direct.save')}
            </Button>
        </>
    );

    return (
        <div data-admin-article-form className="mx-auto max-w-7xl space-y-6">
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
                    <div className="admin-article-actions flex flex-wrap items-center gap-2">
                        {isEditing && (
                            <StatusBadge kind="article" status={status} />
                        )}
                        {isEditing && articleId !== undefined && (
                            <Button variant="outline" asChild>
                                <Link
                                    href={showArticle.url({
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
                className="space-y-6"
                data-admin-article-form-body
            >
                <div
                    data-admin-article-form-grid
                    className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] max-xl:[&_:is(input,select,textarea,button,[contenteditable])]:scroll-mb-40"
                >
                    <div data-admin-article-main className="space-y-4">
                        <section
                            data-admin-article-card="basics"
                            className="space-y-4 rounded-lg border p-5"
                        >
                            <TextField
                                id="title"
                                name="title"
                                label={t('articles.message_1e3475191c')}
                                required
                                maxLength={120}
                                value={draft.title}
                                onChange={(event) =>
                                    handleTitleChange(event.currentTarget.value)
                                }
                                error={errorFor('title') ?? slugError}
                            />
                            <TextField
                                id="subtitle"
                                name="subtitle"
                                label={t('articles.message_3b8b2eef1d')}
                                maxLength={160}
                                value={draft.subtitle}
                                onChange={(event) =>
                                    update(
                                        'subtitle',
                                        event.currentTarget.value,
                                    )
                                }
                                error={errorFor('subtitle')}
                            />
                            <TextareaField
                                id="summary"
                                name="summary"
                                label={t('articles.message_8f9e94e566')}
                                rows={3}
                                maxLength={300}
                                value={draft.summary}
                                onChange={(event) =>
                                    update('summary', event.currentTarget.value)
                                }
                                error={errorFor('summary')}
                            />
                        </section>

                        <section
                            data-admin-article-card="editor"
                            className="space-y-3 rounded-lg border p-5"
                        >
                            <div>
                                <h2 className="font-semibold">
                                    {t('articles.message_67202d8bcd')}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {t('articles.direct.manualSaveHelp')}
                                </p>
                            </div>
                            <ArticleEditor
                                value={draft.body}
                                onChange={(body) => update('body', body)}
                                onInitialContent={normalizeInitialBody}
                                error={errorFor('body')}
                            />
                        </section>
                    </div>

                    <aside data-admin-article-sidebar className="space-y-4">
                        <PublicationSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            status={status}
                            isEditing={isEditing}
                        >
                            {saveControls}
                        </PublicationSection>
                        <TaxonomySection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            categories={categories}
                            tags={tags}
                        />

                        <BylineSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            contributors={contributors}
                        />

                        <FeaturedImageSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            image={featuredImage}
                            onChoose={() => setFeaturedPickerOpen(true)}
                            onRemove={() => {
                                setFeaturedImage(null);
                                update('featured_media_id', null);
                            }}
                        />

                        <AttachmentsSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            onAdd={(type) => {
                                setAttachmentPickerType(type);
                                setAttachmentPickerOpen(true);
                            }}
                        />

                        <LocationsSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            errors={errors}
                            divisions={divisions}
                            districts={districts}
                            upazilas={upazilas}
                        />
                        <SeoSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                            articleId={articleId}
                        />
                        <SponsorshipSection
                            draft={draft}
                            update={update}
                            errorFor={errorFor}
                        />
                    </aside>
                </div>
                <div
                    data-admin-article-save-bar
                    className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6 xl:hidden"
                >
                    {saveControls}
                </div>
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
                type={attachmentPickerType}
                onSelect={selectAttachments}
            />

            <ConfirmDialog
                open={isDialogOpen}
                onOpenChange={handleOpenChange}
                title={t('articles.message_87d2a2b690')}
                description={t('articles.message_44ae637515')}
                cancelLabel={t('articles.stayOnPage')}
                confirmLabel={t('articles.leaveWithoutSaving')}
                onConfirm={leaveWithoutSaving}
            />
        </div>
    );
}
