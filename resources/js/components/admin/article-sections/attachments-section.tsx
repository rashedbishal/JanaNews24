import { useT } from '@/i18n';
import { Button } from '@/components/ui/button';
import { ImagePlus, Trash2, Video } from 'lucide-react';
import type { SectionProps } from './types';

export function AttachmentsSection({
    draft,
    update,
    errorFor,
    onAdd,
}: SectionProps & { onAdd: (type: 'image' | 'video') => void }) {
    const { t } = useT();

    return (
        <section
            data-admin-article-card="attachments"
            className="space-y-4 rounded-lg border p-5"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">
                    {t('articles.message_ea2c212603')}
                </h2>
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onAdd('image')}
                    >
                        <ImagePlus className="mr-2 size-4" />
                        {t('articles.attachImage')}
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onAdd('video')}
                    >
                        <Video className="mr-2 size-4" />
                        {t('articles.attachVideo')}
                    </Button>
                </div>
            </div>
            {draft.attached_media.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t('articles.message_fcb87e4ab6')}
                </p>
            ) : (
                <ul className="space-y-2">
                    {draft.attached_media.map((attachment, attachmentIndex) => (
                        <li
                            key={`${attachment.media_id ?? 'video'}-${attachment.external_video_id ?? attachmentIndex}`}
                            data-admin-article-attachment
                            className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm"
                        >
                            <span className="truncate">
                                {attachment.label ??
                                    t('articles.message_57c36a280a', {
                                        p0:
                                            attachment.media_id ??
                                            String(
                                                attachment.external_video_id,
                                            ),
                                    })}
                            </span>
                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={t('articles.message_f09b16032a')}
                                onClick={() =>
                                    update(
                                        'attached_media',
                                        draft.attached_media
                                            .filter(
                                                (_, index) =>
                                                    index !== attachmentIndex,
                                            )
                                            .map((item, index) => ({
                                                ...item,
                                                order: index,
                                            })),
                                    )
                                }
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
            {errorFor('attached_media') && (
                <p role="alert" className="text-sm text-destructive">
                    {errorFor('attached_media')}
                </p>
            )}
        </section>
    );
}
