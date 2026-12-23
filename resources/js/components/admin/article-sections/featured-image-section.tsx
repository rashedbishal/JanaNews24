import { useT } from '@/i18n';
import { TextField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { MediaImage } from '@/components/admin/media-image';
import { ImagePlus } from 'lucide-react';
import type { MediaPickerItem } from '@/components/admin/media-picker';
import type { SectionProps } from './types';

export function FeaturedImageSection({
    draft,
    update,
    errorFor,
    image: featuredImage,
    onChoose,
    onRemove,
}: SectionProps & {
    image: MediaPickerItem | null;
    onChoose: () => void;
    onRemove: () => void;
}) {
    const { t } = useT();

    return (
        <section
            data-admin-article-card="featured-image"
            className="space-y-3 rounded-lg border p-5"
        >
            <div className="flex items-center justify-between">
                <h2 className="font-semibold">
                    {t('articles.message_ea5e3e58e8')}
                </h2>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onChoose}
                >
                    <ImagePlus className="mr-2 size-4" />
                    {t('articles.message_c47ce7f3f4')}
                </Button>
            </div>
            {featuredImage ? (
                <MediaImage
                    src={featuredImage.url}
                    variants={featuredImage.variants}
                    alt={featuredImage.alt ?? featuredImage.original_name}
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
                    onClick={onRemove}
                >
                    {t('articles.message_b69c5a0faf')}
                </Button>
            )}
            <TextField
                id="featured_image_caption"
                name="featured_image_caption"
                label={t('articles.message_fce9270e32')}
                maxLength={300}
                value={draft.featured_image_caption}
                onChange={(event) =>
                    update('featured_image_caption', event.currentTarget.value)
                }
                error={errorFor('featured_image_caption')}
            />
            <TextField
                id="featured_image_credit"
                name="featured_image_credit"
                label={t('articles.message_4b1f51bc1f')}
                maxLength={100}
                value={draft.featured_image_credit}
                onChange={(event) =>
                    update('featured_image_credit', event.currentTarget.value)
                }
                error={errorFor('featured_image_credit')}
            />
        </section>
    );
}
