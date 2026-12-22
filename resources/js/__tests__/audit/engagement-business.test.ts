import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('engagement and business frontend audit regressions', () => {
    it('uses the localized comment body limit and permission-filtered recipients', () => {
        const source = readFileSync(
            'app/Domains/Engagement/Http/Requests/Public/StoreCommentRequest.php',
            'utf8',
        );
        const notifySource = readFileSync(
            'app/Domains/Notifications/Actions/NotifyCommentModerators.php',
            'utf8',
        );

        expect(source).toContain('public const BODY_MAX = 1500;');
        expect(source).toContain("'max:'.self::BODY_MAX");
        expect(source).toContain("__('requests.comment.body_max'");
        expect(notifySource).toContain('AdminPermission::CommentsModerate');
    });

    it('keeps HTML ad creatives in an empty-sandbox iframe', () => {
        const source = readFileSync(
            'resources/js/components/public/ad-slot.tsx',
            'utf8',
        );

        expect(source).toContain('sandbox=""');
        expect(source).toContain('referrerPolicy="no-referrer"');
    });
});
