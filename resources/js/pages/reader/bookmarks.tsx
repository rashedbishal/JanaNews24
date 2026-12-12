import { Head } from '@inertiajs/react';
import {
    ArticleList,
    type PublicArticlePaginator,
} from '@/components/public/article-list';
import { ReaderPageShell } from '@/components/reader/page-shell';

type Props = {
    articles: PublicArticlePaginator;
    status?: string;
};

export default function ReaderBookmarks({ articles, status }: Props) {
    return (
        <>
            <Head title="সংরক্ষিত সংবাদ" />
            <ReaderPageShell title="আপনার বুকমার্ক">
                {status && (
                    <p role="status" className="text-sm text-green-700">
                        {status}
                    </p>
                )}
                <ArticleList articles={articles} />
            </ReaderPageShell>
        </>
    );
}
