import { notificationPresentation } from '@/lib/notification-presentation';

export function NotificationTypeIcon({ type }: { type: string }) {
    const presentation = notificationPresentation(type);
    const Icon = presentation.icon;

    return (
        <span
            data-admin-notification-icon
            data-tone={presentation.tone}
            aria-hidden="true"
        >
            <Icon />
        </span>
    );
}
