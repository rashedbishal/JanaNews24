import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';

export default function Appearance() {
    return (
        <>
            <Head title="দৃশ্যমানতা সেটিংস" />
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="দৃশ্যমানতা"
                    description="আপনার পছন্দ অনুযায়ী আলো বা অন্ধকার থিম বেছে নিন।"
                />
                <AppearanceTabs />
            </div>
        </>
    );
}
