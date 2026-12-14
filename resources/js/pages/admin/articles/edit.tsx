import { Head } from '@inertiajs/react';
import {
    ArticleForm,
    type ArticleFormProps,
} from '@/components/admin/article-form';
import { useT } from '@/i18n';

type Props = ArticleFormProps & { articleId: number };

export default function EditArticle(props: Props) {
    const { t } = useT();
    return (
        <>
            <Head
                title={props.defaults.title || t('articles.message_1ca3260918')}
            />
            <ArticleForm {...props} />
        </>
    );
}
