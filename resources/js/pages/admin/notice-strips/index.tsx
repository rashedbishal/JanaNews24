import { Head, Link, router } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { FilterBar } from '@/components/admin/filter-bar';
import { NoticeStripStatusBadge } from '@/components/admin/notice-strip-status-badge';
import { PageHeader } from '@/components/admin/page-header';
import { SortableList } from '@/components/admin/sortable-list';
import { Button } from '@/components/ui/button';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';
import { useT } from '@/i18n';
import {
    destroy,
    create as noticeStripCreate,
    edit,
    index as noticeStripsIndex,
    reorder,
    toggle,
} from '@/routes/admin/notice-strips';
import { home as publicHome } from '@/routes/public';
import type { TranslationKey } from '@/i18n';
import type { NoticeSpeedValue } from '@/types/public';

type Item = {
    id: number;
    plain_text: string;
    speed: NoticeSpeedValue;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
    display_order: number;
    status: 'live' | 'scheduled' | 'expired' | 'inactive';
};

type Props = {
    items: Item[];
    filters: { search: string; status: string };
};

const speedLabelKeys = {
    slow: 'noticeStrips.speed.slow',
    normal: 'noticeStrips.speed.normal',
    fast: 'noticeStrips.speed.fast',
} as const satisfies Record<NoticeSpeedValue, TranslationKey>;

function NoticeStripRow({ item }: { item: Item }) {
    const { t, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();

    return (
        <div
            data-admin-notice-row
            data-notice-status={item.status}
            data-active={item.is_active}
            className="space-y-3"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-full lg:basis-0">
                    <p
                        data-admin-notice-copy
                        className="font-medium break-words"
                    >
                        {item.plain_text}
                    </p>
                    <div data-admin-notice-meta>
                        <NoticeStripStatusBadge status={item.status} />
                        <span data-admin-notice-speed>
                            {t(speedLabelKeys[item.speed])}
                        </span>
                        {item.starts_at && (
                            <span data-admin-notice-window>
                                {t('noticeStrips.startsAt')}:{' '}
                                {formatDateTime(item.starts_at)}
                            </span>
                        )}
                        {item.ends_at && (
                            <span data-admin-notice-window>
                                {t('noticeStrips.endsAt')}:{' '}
                                {formatDateTime(item.ends_at)}
                            </span>
                        )}
                        {!item.ends_at && (
                            <span data-admin-notice-window>
                                {t('noticeStrips.noEnd')}
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {hasPermission('notice_strips.toggle') && (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            role="switch"
                            aria-checked={item.is_active}
                            onClick={() =>
                                router.patch(
                                    toggle.url({ noticeStrip: item.id }),
                                    { is_active: !item.is_active },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {item.is_active
                                ? t('noticeStrips.disable')
                                : t('noticeStrips.enable')}
                        </Button>
                    )}
                    {hasPermission('notice_strips.edit') && (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={edit({ noticeStrip: item.id })}>
                                {t('noticeStrips.edit')}
                            </Link>
                        </Button>
                    )}
                    {hasPermission('notice_strips.delete') && (
                        <ConfirmDialog
                            trigger={
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive-outline"
                                >
                                    {t('noticeStrips.delete')}
                                </Button>
                            }
                            title={t('noticeStrips.confirmDeleteTitle')}
                            description={t(
                                'noticeStrips.confirmDeleteDescription',
                            )}
                            confirmLabel={t('noticeStrips.delete')}
                            onConfirm={() =>
                                router.delete(
                                    destroy.url({ noticeStrip: item.id }),
                                )
                            }
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default function NoticeStripsIndex({ items, filters }: Props) {
    const { t } = useT();
    const { hasPermission } = useAdminPermissions();
    const isFiltered = filters.search !== '' || filters.status !== '';

    return (
        <>
            <Head title={t('noticeStrips.title')} />
            <div data-admin-notice-index className="space-y-6">
                <PageHeader
                    title={t('noticeStrips.title')}
                    description={t('noticeStrips.description')}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <a
                                    href={publicHome().url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    {t('noticeStrips.preview')}
                                </a>
                            </Button>
                            {hasPermission('notice_strips.create') && (
                                <Button asChild>
                                    <Link href={noticeStripCreate()}>
                                        {t('noticeStrips.create')}
                                    </Link>
                                </Button>
                            )}
                        </>
                    }
                />
                <FilterBar
                    url={noticeStripsIndex().url}
                    initialValues={filters}
                    filters={[
                        {
                            key: 'search',
                            label: t('noticeStrips.search'),
                            type: 'search',
                            placeholder: t('noticeStrips.searchPlaceholder'),
                        },
                        {
                            key: 'status',
                            label: t('table.status'),
                            type: 'select',
                            options: [
                                {
                                    value: 'live',
                                    label: t('noticeStrips.status.live'),
                                },
                                {
                                    value: 'scheduled',
                                    label: t('noticeStrips.status.scheduled'),
                                },
                                {
                                    value: 'expired',
                                    label: t('noticeStrips.status.expired'),
                                },
                                {
                                    value: 'inactive',
                                    label: t('noticeStrips.status.inactive'),
                                },
                            ],
                        },
                    ]}
                />
                <div data-admin-notice-list>
                    {items.length > 0 ? (
                        isFiltered ? (
                            <div className="space-y-3">
                                {items.map((item) => (
                                    <div
                                        key={item.id}
                                        data-admin-notice-card
                                        className="rounded-lg border bg-background p-4"
                                    >
                                        <NoticeStripRow item={item} />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <>
                                {hasPermission('notice_strips.reorder') ? (
                                    <>
                                        <p className="text-sm text-muted-foreground">
                                            {t('noticeStrips.reorderHint')}
                                        </p>
                                        <SortableList
                                            items={items}
                                            postUrl={reorder.url()}
                                            renderItem={(item) => (
                                                <NoticeStripRow item={item} />
                                            )}
                                        />
                                    </>
                                ) : (
                                    <div className="space-y-3">
                                        {items.map((item) => (
                                            <div
                                                key={item.id}
                                                data-admin-notice-card
                                                className="rounded-lg border bg-background p-4"
                                            >
                                                <NoticeStripRow item={item} />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )
                    ) : (
                        <p
                            data-admin-notice-empty
                            className="rounded-lg border border-dashed p-8 text-center text-muted-foreground"
                        >
                            {t('noticeStrips.noItems')}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
