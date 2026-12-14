import { Head, Link } from '@inertiajs/react';
import { latest as latestRoute, search as searchRoute } from '@/routes/public';

type Props = {
    homeUrl: string;
};

export default function NotFound({ homeUrl }: Props) {
    return (
        <>
            <Head title="পৃষ্ঠা পাওয়া যায়নি" />
            <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="text-sm font-semibold text-primary">ত্রুটি ৪০৪</p>
                <h1 className="text-3xl font-bold">পৃষ্ঠা পাওয়া যায়নি</h1>
                <p className="text-muted-foreground">
                    আপনি যে পৃষ্ঠাটি খুঁজছেন, সেটি পাওয়া যাচ্ছে না।
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <Link
                        href={homeUrl}
                        className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
                    >
                        প্রচ্ছদে ফিরুন
                    </Link>
                    <Link
                        href={latestRoute()}
                        className="rounded-md border px-4 py-2 hover:bg-muted"
                    >
                        সর্বশেষ সংবাদ
                    </Link>
                    <Link
                        href={searchRoute()}
                        className="rounded-md border px-4 py-2 hover:bg-muted"
                    >
                        সংবাদ খুঁজুন
                    </Link>
                </div>
            </main>
        </>
    );
}
