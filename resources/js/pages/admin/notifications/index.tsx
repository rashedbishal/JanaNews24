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
import { useT } from '@/i18n';

type Props = {
    notifications: Paginated<NotificationItem>;
    unreadCount: number;
};

export default function NotificationsIndex({
    notifications,
    unreadCount,
}: Props) {
    const { t, formatDateTime } = useT();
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
            <Head title={t('notifications.message_496a0bca3b')} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold">
                            {t('notifications.message_496a0bca3b')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('notifications.message_6967e7aff9', {
                                count: unreadCount,
                            })}
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <Button
                            variant="outline"
                            onClick={() => router.post(readAll().url)}
                        >
                            <CheckCheck />
                            {t('notifications.message_b665601e5d')}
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
                                            {formatDateTime(
                                                notification.created_at,
                                            )}
                                        </time>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                openNotification(notification)
                                            }
                                        >
                                            {notification.url
                                                ? t(
                                                      'notifications.message_ca8d8709b6',
                                                  )
                                                : notification.read
                                                  ? t(
                                                        'notifications.message_3c20c48820',
                                                    )
                                                  : t(
                                                        'notifications.message_50b4b66ac5',
                                                    )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        <Pagination {...notifications} />
                    </div>
                ) : (
                    <EmptyState
                        title={t('notifications.message_bf786ae9c1')}
                        description={t('notifications.message_64b11605ca')}
                        icon={Bell}
                    />
                )}
            </div>
        </>
    );
}
