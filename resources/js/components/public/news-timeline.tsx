import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { formatDate, toDayPeriodTime } from '@/lib/bangla';
import { latest as latestRoute } from '@/routes/public';
import { show as articleRoute } from '@/routes/public/articles';
import type { DayPeriod } from '@/types/bangla';
import type { PublicArticleCard } from '@/types/public';

type Props = {
    articles: PublicArticleCard[];
    dayPeriods: DayPeriod[];
    serverTime: string;
};

export function NewsTimeline({ articles, dayPeriods, serverTime }: Props) {
    const [selected, setSelected] = useState<string | null>(null);
    const today = formatDate(serverTime, 'j F');
    const entries = articles.map((article) => {
        if (!article.published_at) {
            return { article, period: null, when: '' };
        }

        const { period, clock } = toDayPeriodTime(
            article.published_at,
            dayPeriods,
        );
        const day = formatDate(article.published_at, 'j F');

        return {
            article,
            period,
            when: `${day === today ? '' : `${day}, `}${period} ${clock}`,
        };
    });
    const periods = dayPeriods
        .map((period) => period.label)
        .filter((label) => entries.some((entry) => entry.period === label));
    const visible = entries.filter(
        (entry) => selected === null || entry.period === selected,
    );

    return (
        <aside
            aria-labelledby="timeline-heading"
            className="rounded-xl border bg-card p-4.5"
        >
            <h2 id="timeline-heading" className="text-xl font-bold">
                সময়রেখা
            </h2>
            <p className="text-sm text-muted-foreground">
                দিনের কোন সময়ে কী ঘটল
            </p>
            {periods.length > 1 && (
                <div className="my-3 flex flex-wrap gap-1.5">
                    {[null, ...periods].map((period) => (
                        <button
                            key={period ?? 'all'}
                            type="button"
                            onClick={() => setSelected(period)}
                            aria-pressed={selected === period}
                            className="min-h-9 rounded-full border px-3.5 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                        >
                            {period ?? 'সব'}
                        </button>
                    ))}
                </div>
            )}
            <ol className="mt-3">
                {visible.map(({ article, when }) => (
                    <li key={article.id} className="flex gap-3">
                        <span
                            aria-hidden="true"
                            className="flex w-2.5 shrink-0 flex-col items-center"
                        >
                            <span className="mt-1.5 size-2.5 rounded-full bg-primary" />
                            <span className="w-0.5 flex-1 bg-border" />
                        </span>
                        <Link
                            href={articleRoute({
                                id: article.id,
                                slug: article.slug,
                            })}
                            className="block pb-4 hover:text-primary"
                        >
                            <span className="block text-sm font-bold text-primary">
                                {when}
                                {article.category &&
                                    ` · ${article.category.name}`}
                            </span>
                            {article.is_sponsored && (
                                <span className="mr-1.5 rounded bg-muted px-1.5 text-xs">
                                    স্পনসরকৃত
                                </span>
                            )}
                            <span className="font-semibold">
                                {article.title}
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
            <Link
                href={latestRoute()}
                className="font-bold text-primary hover:underline"
            >
                সর্বশেষ সব খবর
            </Link>
        </aside>
    );
}
