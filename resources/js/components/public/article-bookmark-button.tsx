import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { store, destroy } from '@/routes/public/bookmarks';
import { login } from '@/routes/reader';
import { notice as verificationNotice } from '@/routes/reader/verification';
import type { ReaderSummary } from '@/types/public';

type Props = {
    articleId: number;
    isBookmarked: boolean;
    reader: ReaderSummary | null;
};

export function ArticleBookmarkButton({
    articleId,
    isBookmarked,
    reader,
}: Props) {
    const [processing, setProcessing] = useState(false);

    if (!reader) {
        return (
            <Link
                href={login()}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                বুকমার্ক করতে লগইন করুন
            </Link>
        );
    }

    if (!reader.email_verified) {
        return (
            <Link
                href={verificationNotice()}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                বুকমার্ক করতে ইমেইল যাচাই করুন
            </Link>
        );
    }

    function toggleBookmark() {
        setProcessing(true);
        const options = {
            preserveScroll: true,
            onFinish: () => setProcessing(false),
        };

        if (isBookmarked) {
            router.delete(destroy.url({ id: articleId }), options);
        } else {
            router.post(store.url({ id: articleId }), {}, options);
        }
    }

    return (
        <button
            type="button"
            onClick={toggleBookmark}
            disabled={processing}
            aria-pressed={isBookmarked}
            className="min-h-11 rounded-lg border bg-card px-3 text-sm hover:bg-muted disabled:opacity-50"
        >
            {processing
                ? 'অপেক্ষা করুন…'
                : isBookmarked
                  ? 'বুকমার্ক সরান'
                  : 'বুকমার্ক করুন'}
        </button>
    );
}
