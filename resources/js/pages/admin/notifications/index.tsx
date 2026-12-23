import { Head, router } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import {
    read as readNotification,
    readAll,
} from '@/routes/admin/notifications';
import type { NotificationItem, Paginated } from '@/types';
import { useT } from '@/i18n';
import { formatRelativeTime } from '@/lib/relative-time';
import { NotificationTypeIcon } from '@/components/admin/notification-type-icon';

type Props = {
    notifications: Paginated<NotificationItem>;
    unreadCount: number;
};

export default function NotificationsIndex({
    notifications,
    unreadCount,
}: Props) {
    const { t, locale, formatDateTime } = useT();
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
            <div className="space-y-6" data-admin-notifications-page>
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
                    <div data-admin-notification-list>
                        {notifications.data.map((notification) => {
                            return (
                                <article
                                    key={notification.id}
                                    data-admin-notification-row
                                    data-read={notification.read}
                                >
                                    <NotificationTypeIcon
                                        type={notification.type}
                                    />
                                    <div data-admin-notification-copy>
                                        <div data-admin-notification-title>
                                            {notification.title}
                                            {!notification.read && (
                                                <span
                                                    data-admin-unread-dot
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </div>
                                        <p data-admin-notification-message>
                                            {notification.message}
                                        </p>
                                        <time
                                            data-admin-notification-time
                                            title={formatDateTime(
                                                notification.created_at,
                                            )}
                                        >
                                            {formatRelativeTime(
                                                notification.created_at,
                                                locale,
                                            )}
                                        </time>
                                    </div>
                                    <Button
                                        variant="ghost"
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
                                </article>
                            );
                        })}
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
