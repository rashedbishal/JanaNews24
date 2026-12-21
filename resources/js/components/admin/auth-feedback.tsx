import { AlertCircle } from 'lucide-react';

export function AuthFieldError({
    id,
    message,
}: {
    id: string;
    message?: string;
}) {
    if (!message) {
        return null;
    }

    return (
        <p
            id={id}
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 text-sm leading-relaxed text-destructive"
        >
            <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
            />
            <span>{message}</span>
        </p>
    );
}

export function AuthErrorAlert({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return (
        <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm leading-relaxed text-destructive"
        >
            <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
            />
            <p>{message}</p>
        </div>
    );
}
