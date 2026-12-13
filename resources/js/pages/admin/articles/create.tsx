import { Head } from '@inertiajs/react';
import {
    ArticleDraftForm,
    type ArticleDraftFormProps,
} from '@/components/admin/article-draft-form';
import { useT } from '@/i18n';

export default function CreateArticle(props: ArticleDraftFormProps) {
    const { t } = useT();
    return (
        <>
            <Head title={t('articles.message_fee0dbeabd')} />
            <ArticleDraftForm {...props} />
        </>
    );
}
