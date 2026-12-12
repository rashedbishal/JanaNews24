import { HomepageSections } from '@/components/public/homepage-sections';
import { SeoHead } from '@/components/public/seo-head';
import type { HomepageSection, SeoMetadata } from '@/types/public';

type Props = {
    seo: SeoMetadata;
    sections: HomepageSection[];
};

export default function Home({ seo, sections }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <h1 className="sr-only">বাংলাদেশ ও বিশ্বের খবর</h1>
                <HomepageSections sections={sections} />
            </main>
        </>
    );
}
