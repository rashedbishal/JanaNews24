import { Head, Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { index as analyticsIndex } from '@/routes/admin/analytics';

type DashboardWidgets = {
    my_articles?: {
        drafts: number;
        returned: number;
    };
    review?: {
        waiting: number;
        claimed_by_me: number;
        overdue: number;
    };
    publishing?: {
        approved: number;
        scheduled: {
            id: number;
            title: string;
            scheduled_at: string | null;
        }[];
    };
    published_today?: number;
    comments_pending?: number;
    top_articles?: {
        articles: {
            id: number;
            title: string;
            views: number;
            category: string | null;
            author: string | null;
        }[];
    };
};

type Props = {
    widgets: DashboardWidgets;
};

function Metric({ label, value }: { label: string; value: number }) {
    return (
        <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
        </div>
    );
}

export default function Dashboard({ widgets }: Props) {
    return (
        <>
            <Head title="ড্যাশবোর্ড" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">নিউজরুম ড্যাশবোর্ড</h1>
                    <p className="mt-1 text-muted-foreground">
                        আপনার অনুমতি অনুযায়ী newsroom কার্যক্রমের সারসংক্ষেপ।
                    </p>
                </div>

                {widgets.my_articles && (
                    <Card>
                        <CardHeader>
                            <CardTitle>আমার সংবাদ</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 sm:grid-cols-2">
                            <Metric
                                label="খসড়া"
                                value={widgets.my_articles.drafts}
                            />
                            <Metric
                                label="ফেরত এসেছে"
                                value={widgets.my_articles.returned}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.review && (
                    <Card>
                        <CardHeader>
                            <CardTitle>সম্পাদকীয় পর্যালোচনা</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 sm:grid-cols-3">
                            <Metric
                                label="দাবির অপেক্ষায়"
                                value={widgets.review.waiting}
                            />
                            <Metric
                                label="আমার দাবি"
                                value={widgets.review.claimed_by_me}
                            />
                            <Metric
                                label="সময়সীমা পেরিয়েছে"
                                value={widgets.review.overdue}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.publishing && (
                    <Card>
                        <CardHeader>
                            <CardTitle>প্রকাশনা</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Metric
                                label="প্রকাশের অপেক্ষায় অনুমোদিত"
                                value={widgets.publishing.approved}
                            />
                            <div>
                                <h2 className="mb-2 text-sm font-medium">
                                    নির্ধারিত সংবাদ
                                </h2>
                                {widgets.publishing.scheduled.length ? (
                                    <ul className="space-y-2">
                                        {widgets.publishing.scheduled.map(
                                            (article) => (
                                                <li
                                                    key={article.id}
                                                    className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm"
                                                >
                                                    <span>{article.title}</span>
                                                    <time className="text-muted-foreground">
                                                        {article.scheduled_at
                                                            ? new Date(
                                                                  article.scheduled_at,
                                                              ).toLocaleString(
                                                                  'bn-BD',
                                                                  {
                                                                      timeZone:
                                                                          'Asia/Dhaka',
                                                                  },
                                                              )
                                                            : 'সময় নির্ধারিত নয়'}
                                                    </time>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        কোনো নির্ধারিত সংবাদ নেই।
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {widgets.published_today !== undefined && (
                    <Card>
                        <CardHeader>
                            <CardTitle>আজকের প্রকাশনা</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Metric
                                label="আজ প্রকাশিত সংবাদ"
                                value={widgets.published_today}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.comments_pending !== undefined && (
                    <Card>
                        <CardHeader>
                            <CardTitle>মন্তব্য মডারেশন</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Metric
                                label="মডারেশনের অপেক্ষায়"
                                value={widgets.comments_pending}
                            />
                        </CardContent>
                    </Card>
                )}

                {widgets.top_articles && (
                    <Card>
                        <CardHeader>
                            <CardTitle>গত ২৪ ঘণ্টার জনপ্রিয় সংবাদ</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            {widgets.top_articles.articles.length ? (
                                <ol className="space-y-2">
                                    {widgets.top_articles.articles.map(
                                        (article) => (
                                            <li
                                                key={article.id}
                                                className="flex justify-between gap-3"
                                            >
                                                <span className="truncate">
                                                    {article.title}
                                                </span>
                                                <span className="shrink-0">
                                                    {article.views.toLocaleString(
                                                        'bn-BD',
                                                    )}
                                                </span>
                                            </li>
                                        ),
                                    )}
                                </ol>
                            ) : (
                                <p className="text-muted-foreground">
                                    এই সময়ে কোনো ভিউ নেই।
                                </p>
                            )}
                            <Link
                                href={analyticsIndex()}
                                className="inline-block text-primary hover:underline"
                            >
                                বিস্তারিত অ্যানালিটিক্স
                            </Link>
                        </CardContent>
                    </Card>
                )}

                {Object.keys(widgets).length === 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>স্বাগতম</CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground">
                            এই ড্যাশবোর্ডে দেখানোর মতো কোনো উইজেট আপনার অনুমতির সঙ্গে
                            যুক্ত নেই।
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}
