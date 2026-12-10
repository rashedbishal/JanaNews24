import { Head } from '@inertiajs/react';

export default function Home() {
    return (
        <>
            <Head title="প্রচ্ছদ" />
            <main className="mx-auto flex min-h-svh max-w-5xl flex-col items-center justify-center gap-4 px-6 text-center">
                <h1 className="text-4xl font-bold">JanaNews24</h1>
                <p className="text-muted-foreground">
                    বাংলা ডিজিটাল সংবাদপত্র প্রস্তুত করা হচ্ছে।
                </p>
            </main>
        </>
    );
}
