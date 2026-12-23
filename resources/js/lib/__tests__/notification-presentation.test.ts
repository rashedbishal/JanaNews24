import { describe, expect, it } from 'vitest';
import { notificationPresentation } from '@/lib/notification-presentation';

describe('notificationPresentation', () => {
    it('uses the neutral fallback for unknown notification types', () => {
        expect(notificationPresentation('future_unknown_action').tone).toBe(
            'neutral',
        );
    });

    it('maps known comments and failed publishing notifications to their tones', () => {
        expect(
            notificationPresentation('comments_awaiting_moderation').tone,
        ).toBe('comment');
        expect(notificationPresentation('scheduled_publish_failed').tone).toBe(
            'warning',
        );
    });
});
