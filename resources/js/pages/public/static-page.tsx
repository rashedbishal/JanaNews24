import { SeoHead } from '@/components/public/seo-head';
import type { SeoMetadata } from '@/types/public';

type Props = {
    page: {
        title: string;
        body: string;
    };
    seo: SeoMetadata;
};

export default function PublicStaticPage({ page, seo }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto min-h-[55svh] max-w-4xl space-y-6 px-5 py-10">
                <h1 className="text-3xl font-bold">{page.title}</h1>
                {page.body ? (
                    <div className="leading-8 whitespace-pre-line">
                        {page.body}
                    </div>
                ) : (
                    <p className="text-muted-foreground">
                        এই পৃষ্ঠার তথ্য শিগগিরই প্রকাশ করা হবে।
                    </p>
                )}
            </main>
        </>
    );
}
