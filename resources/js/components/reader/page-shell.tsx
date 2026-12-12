import type { ReactNode } from 'react';

type Props = {
    title: string;
    children: ReactNode;
};

export function ReaderPageShell({ title, children }: Props) {
    return (
        <main className="mx-auto min-h-[55svh] max-w-3xl space-y-6 px-5 py-10">
            <h1 className="text-3xl font-bold">{title}</h1>
            {children}
        </main>
    );
}

export function ReaderForm({ children }: { children: ReactNode }) {
    return (
        <div className="max-w-xl rounded-lg border bg-card p-6 shadow-sm">
            {children}
        </div>
    );
}
