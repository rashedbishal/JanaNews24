import { Badge } from '@/components/ui/badge';
import type { ArticleStatus, CommentStatus, RevisionStatus } from '@/types';

type StatusKind = 'article' | 'revision' | 'comment';
type Status = ArticleStatus | RevisionStatus | CommentStatus;

const labels: Record<string, string> = {
    'article:draft': 'খসড়া',
    'article:pending_review': 'পর্যালোচনার অপেক্ষায়',
    'article:in_review': 'পর্যালোচনাধীন',
    'article:revision_requested': 'সংশোধন প্রয়োজন',
    'article:approved': 'অনুমোদিত',
    'article:scheduled': 'নির্ধারিত',
    'article:published': 'প্রকাশিত',
    'article:rejected': 'প্রত্যাখ্যাত',
    'article:archived': 'আর্কাইভ করা',
    'revision:draft': 'খসড়া',
    'revision:pending_review': 'পর্যালোচনার অপেক্ষায়',
    'revision:approved': 'অনুমোদিত',
    'revision:published': 'প্রকাশিত',
    'revision:rejected': 'প্রত্যাখ্যাত',
    'revision:superseded': 'প্রতিস্থাপিত',
    'comment:pending': 'অপেক্ষমাণ',
    'comment:approved': 'অনুমোদিত',
    'comment:rejected': 'প্রত্যাখ্যাত',
    'comment:spam': 'স্প্যাম',
    'comment:hidden': 'লুকানো',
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

    return (
        <Badge
            variant="outline"
            className={colors[status] ?? ''}
            data-status-kind={kind}
            data-status={status}
        >
            {labels[key] ?? status}
        </Badge>
    );
}
