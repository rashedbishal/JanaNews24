import {
    Bell,
    FileText,
    MessageSquare,
    TriangleAlert,
    type LucideIcon,
} from 'lucide-react';

export type NotificationPresentation = {
    icon: LucideIcon;
    tone: 'article' | 'comment' | 'warning' | 'neutral';
};

const articleActions = new Set([
    'article_approved',
    'article_claimed',
    'article_published',
    'article_rejected',
    'article_submitted',
    'revision_requested',
]);

export function notificationPresentation(
    type: string,
): NotificationPresentation {
    if (articleActions.has(type)) {
        return { icon: FileText, tone: 'article' };
    }

    if (type === 'comments_awaiting_moderation') {
        return { icon: MessageSquare, tone: 'comment' };
    }

    if (type === 'review_overdue' || type === 'scheduled_publish_failed') {
        return { icon: TriangleAlert, tone: 'warning' };
    }

    return { icon: Bell, tone: 'neutral' };
}
