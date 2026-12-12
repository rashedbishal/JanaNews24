import { Head, router } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    read as readNotification,
    readAll,
} from '@/routes/admin/notifications';
import type { NotificationItem, Paginated } from '@/types';

type Props = {
    notifications: Paginated<NotificationItem>;
    unreadCount: number;
};

export default function NotificationsIndex({
    notifications,
    unreadCount,
}: Props) {
    function openNotification(notification: NotificationItem): void {
        router.post(
            readNotification(notification.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (notification.url) {
                        router.visit(notification.url);
                    }
                },
            },
        );
    }

    return (
        <>
            <Head title="বিজ্ঞপ্তি" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold">বিজ্ঞপ্তি</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {unreadCount}টি অপঠিত বিজ্ঞপ্তি
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <Button
                            variant="outline"
                            onClick={() => router.post(readAll().url)}
                        >
                            <CheckCheck />
                            সব পড়া হয়েছে হিসেবে চিহ্নিত করুন
                        </Button>
                    )}
                </div>

                {notifications.data.length ? (
                    <div className="space-y-3">
                        {notifications.data.map((notification) => (
                            <Card
                                key={notification.id}
                                className={
                                    notification.read
                                        ? 'opacity-75'
                                        : 'border-primary/40'
                                }
                            >
                                <CardHeader className="pb-2">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        {!notification.read && (
                                            <Bell
                                                aria-hidden="true"
                                                className="size-4 text-primary"
                                            />
                                        )}
                                        {notification.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-sm text-muted-foreground">
                                        {notification.message}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <time className="text-xs text-muted-foreground">
                                            {new Date(
                                                notification.created_at,
                                            ).toLocaleString('bn-BD', {
                                                timeZone: 'Asia/Dhaka',
                                            })}
                                        </time>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                openNotification(notification)
                                            }
                                        >
                                            {notification.url
                                                ? 'সংবাদ দেখুন'
                                                : notification.read
                                                  ? 'পড়া হয়েছে'
                                                  : 'পড়া হয়েছে চিহ্নিত করুন'}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        <Pagination {...notifications} />
                    </div>
                ) : (
                    <EmptyState
                        title="কোনো বিজ্ঞপ্তি নেই"
                        description="আপনার জন্য নতুন বিজ্ঞপ্তি এলে এখানে দেখা যাবে।"
                        icon={Bell}
                    />
                )}
            </div>
        </>
    );
}
