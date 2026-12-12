import { SeoHead } from '@/components/public/seo-head';
import type { SeoMetadata } from '@/types/public';

type Props = {
    seo: SeoMetadata;
};

export default function Home({ seo }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto flex min-h-[55svh] max-w-5xl flex-col items-center justify-center gap-5 px-6 py-16 text-center">
                <p className="text-sm font-semibold tracking-wide text-primary">
                    বাংলাদেশের সংবাদমাধ্যম
                </p>
                <h1 className="text-4xl leading-tight font-bold md:text-6xl">
                    বাংলাদেশ ও বিশ্বের খবর
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
                    রাজনীতি, অর্থনীতি, খেলাধুলা, বিনোদন ও প্রতিদিনের গুরুত্বপূর্ণ সংবাদ
                    নির্ভরযোগ্যভাবে জানতে থাকুন JanaNews24-এর সঙ্গে।
                </p>
            </main>
        </>
    );
}
