import { Badge } from '@/components/ui/badge';
import { useT, type TranslationKey } from '@/i18n';
import type { ArticleStatus, CommentStatus } from '@/types';

type StatusKind = 'article' | 'comment';
type Status = ArticleStatus | CommentStatus;

const labels: Record<string, TranslationKey> = {
    'article:scheduled': 'status.article.scheduled',
    'article:published': 'status.article.published',
    'article:archived': 'status.article.archived',
    'comment:pending': 'status.comment.pending',
    'comment:approved': 'status.comment.approved',
    'comment:rejected': 'status.comment.rejected',
    'comment:spam': 'status.comment.spam',
    'comment:hidden': 'status.comment.hidden',
};

export function StatusBadge({
    kind,
    status,
}: {
    kind: StatusKind;
    status: Status;
}) {
    const key = `${kind}:${status}`;
    const { t } = useT();

    return (
        <Badge
            variant="outline"
            className="admin-status-pill"
            data-status-kind={kind}
            data-status={status}
        >
            {labels[key] ? t(labels[key]) : status}
        </Badge>
    );
}
