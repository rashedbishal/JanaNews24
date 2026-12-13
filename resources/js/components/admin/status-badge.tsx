import { Badge } from '@/components/ui/badge';
import { useT, type TranslationKey } from '@/i18n';
import type { ArticleStatus, CommentStatus, RevisionStatus } from '@/types';

type StatusKind = 'article' | 'revision' | 'comment';
type Status = ArticleStatus | RevisionStatus | CommentStatus;

const labels: Record<string, TranslationKey> = {
    'article:draft': 'status.article.draft',
    'article:pending_review': 'status.article.pending_review',
    'article:in_review': 'status.article.in_review',
    'article:revision_requested': 'status.article.revision_requested',
    'article:approved': 'status.article.approved',
    'article:scheduled': 'status.article.scheduled',
    'article:published': 'status.article.published',
    'article:rejected': 'status.article.rejected',
    'article:archived': 'status.article.archived',
    'revision:draft': 'status.revision.draft',
    'revision:pending_review': 'status.revision.pending_review',
    'revision:approved': 'status.revision.approved',
    'revision:published': 'status.revision.published',
    'revision:rejected': 'status.revision.rejected',
    'revision:superseded': 'status.revision.superseded',
    'comment:pending': 'status.comment.pending',
    'comment:approved': 'status.comment.approved',
    'comment:rejected': 'status.comment.rejected',
    'comment:spam': 'status.comment.spam',
    'comment:hidden': 'status.comment.hidden',
};

const colors: Record<string, string> = {
    approved:
        'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    published:
        'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    pending_review:
        'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    pending:
        'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    in_review:
        'border-transparent bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
    scheduled:
        'border-transparent bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
    revision_requested:
        'border-transparent bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
    rejected:
        'border-transparent bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    spam: 'border-transparent bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    draft: 'border-transparent bg-muted text-muted-foreground',
    archived: 'border-transparent bg-muted text-muted-foreground',
    superseded: 'border-transparent bg-muted text-muted-foreground',
    hidden: 'border-transparent bg-muted text-muted-foreground',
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
