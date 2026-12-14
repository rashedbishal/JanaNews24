import { Head } from '@inertiajs/react';
import {
    ArticleForm,
    type ArticleFormProps,
} from '@/components/admin/article-form';
import { useT } from '@/i18n';

export default function CreateArticle(props: ArticleFormProps) {
    const { t } = useT();
    return (
        <>
            <Head title={t('articles.message_fee0dbeabd')} />
            <ArticleForm {...props} />
        </>
    );
}
