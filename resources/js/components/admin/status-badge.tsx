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

const colors: Record<string, string> = {
    published:
        'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    pending:
        'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    scheduled:
        'border-transparent bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
    rejected:
        'border-transparent bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    spam: 'border-transparent bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    archived:
        'border-transparent bg-muted text-neutral-600 dark:text-neutral-300',
    hidden: 'border-transparent bg-muted text-neutral-600 dark:text-neutral-300',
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
            className={colors[status] ?? ''}
            data-status-kind={kind}
            data-status={status}
        >
            {labels[key] ? t(labels[key]) : status}
        </Badge>
    );
}
