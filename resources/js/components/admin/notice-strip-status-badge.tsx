import { Badge } from '@/components/ui/badge';
import { useT, type TranslationKey } from '@/i18n';

type Status = 'live' | 'scheduled' | 'expired' | 'inactive';

const labelKeys = {
    live: 'noticeStrips.status.live',
    scheduled: 'noticeStrips.status.scheduled',
    expired: 'noticeStrips.status.expired',
    inactive: 'noticeStrips.status.inactive',
} as const satisfies Record<Status, TranslationKey>;

export function NoticeStripStatusBadge({ status }: { status: Status }) {
    const { t } = useT();

    return (
        <Badge
            variant="outline"
            className="admin-status-pill"
            data-status={status}
        >
            {t(labelKeys[status])}
        </Badge>
    );
}
