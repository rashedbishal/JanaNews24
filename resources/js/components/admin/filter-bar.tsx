import { selectClass } from '@/lib/control-styles';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { router } from '@inertiajs/react';
import { useT } from '@/i18n';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type FilterOption = { value: string; label: string };

export type FilterDefinition =
    | {
          key: string;
          label: string;
          type: 'search';
          placeholder?: string;
      }
    | {
          key: string;
          label: string;
          type: 'select';
          options: FilterOption[];
      }
    | {
          key: string;
          label: string;
          type: 'date';
      };

type Props = {
    url: string;
    filters: FilterDefinition[];
    initialValues?: Record<string, string>;
    debounceMs?: number;
};

export function FilterBar({
    url,
    filters,
    initialValues = {},
    debounceMs = 300,
}: Props) {
    const { t } = useT();

    const [values, setValues] = useState<Record<string, string>>(() =>
        Object.fromEntries(
            filters.map((filter) => [
                filter.key,
                initialValues[filter.key] ?? '',
            ]),
        ),
    );
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Below `md` only the search field shows until the rest are asked for.
    const [expanded, setExpanded] = useState(false);
    const foldable = filters.filter((filter) => filter.type !== 'search');

    useEffect(() => {
        if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
        }

        setValues(
            Object.fromEntries(
                filters.map((filter) => [
                    filter.key,
                    initialValues[filter.key] ?? '',
                ]),
            ),
        );
    }, [filters, initialValues]);

    useEffect(
        () => () => {
            if (timer.current !== null) {
                clearTimeout(timer.current);
            }
        },
        [],
    );

    function submit(nextValues: Record<string, string>): void {
        const query = Object.fromEntries(
            Object.entries(nextValues).filter(([, value]) => value !== ''),
        );

        router.get(url, query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function changeValue(key: string, value: string, debounce: boolean): void {
        const nextValues = { ...values, [key]: value };
        setValues(nextValues);

        if (timer.current !== null) {
            clearTimeout(timer.current);
        }

        if (debounce) {
            timer.current = setTimeout(() => submit(nextValues), debounceMs);
            return;
        }

        submit(nextValues);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
        }

        submit(values);
    }

    return (
        <form
            onSubmit={handleSubmit}
            data-admin-filter-bar
            data-expanded={expanded}
            className="flex flex-wrap items-end gap-3 rounded-lg border p-4"
        >
            {filters.map((filter) => (
                <div
                    key={filter.key}
                    className={cn(
                        'min-w-48 flex-1 gap-2',
                        filter.type !== 'search' && !expanded
                            ? 'hidden md:grid'
                            : 'grid',
                    )}
                >
                    <Label htmlFor={`filter-${filter.key}`}>
                        {filter.label}
                    </Label>
                    {filter.type === 'search' ? (
                        <div className="relative">
                            <Search
                                aria-hidden="true"
                                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                            <Input
                                id={`filter-${filter.key}`}
                                type="search"
                                value={values[filter.key] ?? ''}
                                placeholder={filter.placeholder}
                                onChange={(event) =>
                                    changeValue(
                                        filter.key,
                                        event.currentTarget.value,
                                        true,
                                    )
                                }
                                className="pl-9"
                            />
                        </div>
                    ) : filter.type === 'date' ? (
                        <Input
                            id={`filter-${filter.key}`}
                            type="date"
                            value={values[filter.key] ?? ''}
                            onChange={(event) =>
                                changeValue(
                                    filter.key,
                                    event.currentTarget.value,
                                    false,
                                )
                            }
                        />
                    ) : (
                        <select
                            id={`filter-${filter.key}`}
                            value={values[filter.key] ?? ''}
                            onChange={(event) =>
                                changeValue(
                                    filter.key,
                                    event.currentTarget.value,
                                    false,
                                )
                            }
                            className={selectClass}
                        >
                            <option value="">{t('common.all')}</option>
                            {filter.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
            ))}
            {foldable.length > 1 && (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full md:hidden"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(!expanded)}
                >
                    <SlidersHorizontal />
                    {t('common.filters')}
                </Button>
            )}
        </form>
    );
}
