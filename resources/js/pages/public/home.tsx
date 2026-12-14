import { HomepageSections } from '@/components/public/homepage-sections';
import { AdSlot } from '@/components/public/ad-slot';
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
            <main className="mx-auto max-w-7xl space-y-6 px-4 py-4">
                <h1 className="sr-only">বাংলাদেশ ও বিশ্বের খবর</h1>
                <AdSlot placementKey="home_top" />
                <HomepageSections sections={sections} />
            </main>
        </>
    );
}
