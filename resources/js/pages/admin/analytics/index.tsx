import { Head } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type ArticleMetric = {
    id: number;
    title: string;
    views: number;
    category: string | null;
    author: string | null;
};

type Breakdown = {
    name: string;
    views: number;
};

type Props = {
    top_articles: {
        '24h': ArticleMetric[];
        '7d': ArticleMetric[];
        '30d': ArticleMetric[];
    };
    views_by_day: { date: string; views: number }[];
    by_category: Breakdown[];
    by_device: Breakdown[];
    by_referrer: Breakdown[];
    by_author: Breakdown[];
};

function ArticleList({
    title,
    articles,
}: {
    title: string;
    articles: ArticleMetric[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {articles.length ? (
                    <ol className="space-y-3">
                        {articles.map((article, index) => (
                            <li
                                key={article.id}
                                className="flex items-start justify-between gap-3 border-b pb-3 last:border-0"
                            >
                                <div className="flex min-w-0 gap-3">
                                    <span className="text-muted-foreground">
                                        {index + 1}.
                                    </span>
                                    <div className="min-w-0">
                                        <p className="font-medium">
                                            {article.title}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {[article.category, article.author]
                                                .filter(Boolean)
                                                .join(' · ') || 'তথ্য নেই'}
                                        </p>
                                    </div>
                                </div>
                                <span className="shrink-0 font-semibold">
                                    {article.views.toLocaleString('bn-BD')}
                                </span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        এই সময়ে কোনো ভিউ নেই।
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

function BreakdownCard({ title, rows }: { title: string; rows: Breakdown[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {rows.length ? (
                    <ol className="space-y-2">
                        {rows.map((row) => (
                            <li
                                key={row.name}
                                className="flex justify-between gap-3 text-sm"
                            >
                                <span className="truncate">{row.name}</span>
                                <span className="shrink-0 font-medium">
                                    {row.views.toLocaleString('bn-BD')}
                                </span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        দেখানোর মতো তথ্য নেই।
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

export default function AnalyticsIndex({
    top_articles,
    views_by_day,
    by_category,
    by_device,
    by_referrer,
    by_author,
}: Props) {
    const maxViews = Math.max(1, ...views_by_day.map((day) => day.views));

    return (
        <>
            <Head title="অ্যানালিটিক্স" />
            <div className="space-y-6">
                <header>
                    <h1 className="text-2xl font-semibold">অ্যানালিটিক্স</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        গত ৩০ দিনের সংবাদ পাঠের সারসংক্ষেপ।
                    </p>
                </header>

                <Card>
                    <CardHeader>
                        <CardTitle>প্রতিদিনের ভিউ · ৩০ দিন</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div
                            role="img"
                            aria-label="গত ৩০ দিনের প্রতিদিনের সংবাদ ভিউ"
                            className="flex h-48 items-end gap-1 border-b"
                        >
                            {views_by_day.map((day) => (
                                <div
                                    key={day.date}
                                    title={`${day.date}: ${day.views}`}
                                    className="flex h-full flex-1 items-end"
                                >
                                    <div
                                        className="w-full rounded-t bg-primary"
                                        style={{
                                            height: `${Math.max(2, (day.views / maxViews) * 100)}%`,
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                            <span>{views_by_day[0]?.date}</span>
                            <span>
                                {views_by_day.at(-1)?.date} · সর্বোচ্চ{' '}
                                {maxViews.toLocaleString('bn-BD')}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 xl:grid-cols-3">
                    <ArticleList
                        title="শীর্ষ সংবাদ · ২৪ ঘণ্টা"
                        articles={top_articles['24h']}
                    />
                    <ArticleList
                        title="শীর্ষ সংবাদ · ৭ দিন"
                        articles={top_articles['7d']}
                    />
                    <ArticleList
                        title="শীর্ষ সংবাদ · ৩০ দিন"
                        articles={top_articles['30d']}
                    />
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <BreakdownCard title="বিভাগ অনুযায়ী" rows={by_category} />
                    <BreakdownCard title="ডিভাইস অনুযায়ী" rows={by_device} />
                    <BreakdownCard title="রেফারার ডোমেইন" rows={by_referrer} />
                    <BreakdownCard title="লেখক অনুযায়ী" rows={by_author} />
                </div>
            </div>
        </>
    );
}
