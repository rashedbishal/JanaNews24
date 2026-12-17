import { useState, type ComponentProps, type FormEvent } from 'react';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

/** Counts characters the way PHP's `max` rule does (code points, not UTF-16 units). */
export function countCharacters(value: string): number {
    return Array.from(value).length;
}

const WARN_AT = 0.9;

function toText(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : '';
}

/**
 * Tracks the length of a text control. Controlled fields pass `value`; for
 * uncontrolled fields the returned `onInput` keeps the count in step.
 */
export function useCharCount(
    value: unknown,
    defaultValue: unknown,
): { count: number; onInput: (event: FormEvent<HTMLElement>) => void } {
    const [typed, setTyped] = useState(() =>
        countCharacters(toText(defaultValue)),
    );

    return {
        count:
            value === undefined || value === null
                ? typed
                : countCharacters(toText(value)),
        onInput: (event) => {
            const target = event.currentTarget as HTMLInputElement;
            setTyped(countCharacters(target.value));
        },
    };
}

/**
 * "42/120" under a field. The line is always one text row tall and right
 * aligned, so counting never moves the form. Screen readers hear the
 * remaining count only near the limit, not on every keystroke.
 */
export function CharCounter({ count, max }: { count: number; max: number }) {
    const { t } = useT();
    const nearLimit = count >= max * WARN_AT;
    const atLimit = count >= max;

    return (
        <div className="flex justify-end text-xs leading-4">
            <span
                aria-hidden="true"
                className={cn(
                    'text-muted-foreground tabular-nums',
                    nearLimit && 'text-amber-700 dark:text-amber-400',
                    atLimit && 'font-medium text-destructive dark:text-red-400',
                )}
            >
                {t('common.charCount', { count, max })}
            </span>
            <span className="sr-only" role="status" aria-live="polite">
                {atLimit
                    ? t('common.charLimitReached', { max })
                    : nearLimit
                      ? t('common.charsLeft', { count: max - count })
                      : ''}
            </span>
        </div>
    );
}

/** A plain `Input` with its counter underneath, for fields outside `TextField`. */
export function CountedInput({
    maxLength,
    onInput,
    ...props
}: ComponentProps<typeof Input> & { maxLength: number }) {
    const counter = useCharCount(props.value, props.defaultValue);

    return (
        <>
            <Input
                {...props}
                maxLength={maxLength}
                onInput={(event) => {
                    counter.onInput(event);
                    onInput?.(event);
                }}
            />
            <CharCounter count={counter.count} max={maxLength} />
        </>
    );
}
