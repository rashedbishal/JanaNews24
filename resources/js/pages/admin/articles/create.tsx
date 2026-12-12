import { Head } from '@inertiajs/react';
import {
    ArticleDraftForm,
    type ArticleDraftFormProps,
} from '@/components/admin/article-draft-form';

export default function CreateArticle(props: ArticleDraftFormProps) {
    return (
        <>
            <Head title="নতুন সংবাদ" />
            <ArticleDraftForm {...props} />
        </>
    );
}
