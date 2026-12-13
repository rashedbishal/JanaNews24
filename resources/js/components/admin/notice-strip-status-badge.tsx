import { Badge } from '@/components/ui/badge';
import { useT, type TranslationKey } from '@/i18n';

type Status = 'active' | 'scheduled' | 'expired' | 'inactive';

const labelKeys = {
    active: 'noticeStrips.status.active',
    scheduled: 'noticeStrips.status.scheduled',
    expired: 'noticeStrips.status.expired',
    inactive: 'noticeStrips.status.inactive',
} as const satisfies Record<Status, TranslationKey>;

const colors: Record<Status, string> = {
    active: 'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    scheduled:
        'border-transparent bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
    expired:
        'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    inactive: 'border-transparent bg-muted text-muted-foreground',
};

export function NoticeStripStatusBadge({ status }: { status: Status }) {
    const { t } = useT();

    return (
        <Badge
            variant="outline"
            className={colors[status]}
            data-status={status}
        >
            {t(labelKeys[status])}
        </Badge>
    );
}
