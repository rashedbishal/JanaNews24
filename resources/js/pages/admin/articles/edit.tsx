import { Head } from '@inertiajs/react';
import {
    ArticleDraftForm,
    type ArticleDraftFormProps,
} from '@/components/admin/article-draft-form';

export default function EditArticle(props: ArticleDraftFormProps) {
    return (
        <>
            <Head title={props.defaults.title || 'সংবাদ সম্পাদনা'} />
            <ArticleDraftForm {...props} />
        </>
    );
}
