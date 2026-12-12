import { Head, Link } from '@inertiajs/react';

type Props = {
    homeUrl: string;
};

export default function ServerError({ homeUrl }: Props) {
    return (
        <>
            <Head title="সার্ভারে সমস্যা হয়েছে" />
            <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="text-sm font-semibold text-primary">ত্রুটি ৫০০</p>
                <h1 className="text-3xl font-bold">সাময়িক সমস্যা হয়েছে</h1>
                <p className="text-muted-foreground">
                    অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।
                </p>
                <Link
                    href={homeUrl}
                    className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
                >
                    প্রচ্ছদে ফিরুন
                </Link>
            </main>
        </>
    );
}
