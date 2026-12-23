import { useState } from 'react';
import { router } from '@inertiajs/react';
import ArticlePublishController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/ArticlePublishController';
import DirectArticleController from '@/actions/App/Domains/Editorial/Http/Controllers/Admin/DirectArticleController';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { Button } from '@/components/ui/button';
import type { ArticleStatus } from '@/types';
import { useT } from '@/i18n';

type Props = {
    articleId: number;
    status: ArticleStatus;
    scheduledAt: string | null;
    can: {
        publish: boolean;
        archive: boolean;
    };
};

export function ArticlePublicationPanel({
    articleId,
    status,
    scheduledAt,
    can,
}: Props) {
    const { t, formatDateTime } = useT();
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);

    function post(url: string, data: Record<string, string> = {}): void {
        setError('');
        setProcessing(true);
        router.post(url, data, {
            preserveScroll: true,
            onError: (errors) =>
                setError(
                    Object.values(errors).find(
                        (message): message is string =>
                            typeof message === 'string',
                    ) ?? t('articles.message_fb80ead388'),
                ),
            onFinish: () => setProcessing(false),
        });
    }

    const article = { article: articleId };

    return (
        <section
            data-admin-article-publication
            className="space-y-4 rounded-lg border p-5"
        >
            <h2 className="font-semibold">
                {t('articles.direct.publication')}
            </h2>
            {scheduledAt && (
                <p className="text-sm text-muted-foreground">
                    {t('articles.direct.goLiveAt')}{' '}
                    {formatDateTime(scheduledAt)}
                </p>
            )}

            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}

            <div className="flex flex-wrap gap-2">
                {status === 'scheduled' && can.publish && (
                    <ConfirmDialog
                        trigger={
                            <Button disabled={processing}>
                                {t('articles.direct.publishNow')}
                            </Button>
                        }
                        title={t('articles.direct.publishNow')}
                        description={t('articles.direct.publishNowConfirm')}
                        confirmLabel={t('articles.direct.publishNow')}
                        onConfirm={() =>
                            post(
                                DirectArticleController.publishNow.url(article),
                            )
                        }
                    />
                )}
                {can.archive && (
                    <ConfirmDialog
                        trigger={
                            <Button variant="destructive" disabled={processing}>
                                {t('articles.direct.archive')}
                            </Button>
                        }
                        title={t('articles.direct.archive')}
                        description={t('articles.direct.archiveConfirm')}
                        confirmLabel={t('articles.direct.archive')}
                        onConfirm={() =>
                            post(ArticlePublishController.archive.url(article))
                        }
                    />
                )}
            </div>
        </section>
    );
}
