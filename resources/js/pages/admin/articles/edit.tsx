import { Head } from '@inertiajs/react';
import {
    ArticleWorkflowPanel,
    type ArticleWorkflowData,
} from '@/components/admin/article-workflow-panel';
import {
    ArticleDraftForm,
    type ArticleDraftFormProps,
} from '@/components/admin/article-draft-form';

type Props = ArticleDraftFormProps & {
    articleId: number;
    workflow: ArticleWorkflowData;
};

export default function EditArticle({ workflow, ...props }: Props) {
    return (
        <>
            <Head title={props.defaults.title || 'সংবাদ সম্পাদনা'} />
            <div className="mx-auto mb-6 max-w-7xl">
                <ArticleWorkflowPanel
                    articleId={props.articleId}
                    workflow={workflow}
                />
            </div>
            <ArticleDraftForm {...props} />
        </>
    );
}
