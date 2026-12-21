import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const auditEnabled = process.env.RUN_AUDIT_TESTS === '1';

describe.skipIf(!auditEnabled)(
    '57E gated engagement and business frontend audit',
    () => {
        it('shows the comment body limit mismatch in server validation source', () => {
            const source = readFileSync(
                'app/Domains/Engagement/Http/Requests/Public/StoreCommentRequest.php',
                'utf8',
            );

            expect(source).toContain("'max:1500'");
            expect(source).toContain('মন্তব্য ৫০০০ অক্ষরের মধ্যে লিখুন।');
        });

        it('shows comment notifications are sent to all active staff', () => {
            const source = readFileSync(
                'app/Domains/Notifications/Actions/NotifyCommentModerators.php',
                'utf8',
            );

            expect(source).toContain('activeStaff()');
            expect(source).not.toContain('CommentsModerate');
        });

        it('shows newsletter confirmation and unsubscribe routes do not expire tokens', () => {
            const source = readFileSync(
                'app/Domains/Engagement/Http/Controllers/Public/NewsletterController.php',
                'utf8',
            );

            expect(source).toContain("where('confirmation_token', $token)");
            expect(source).toContain("where('unsubscribe_token', $token)");
            expect(source).not.toContain('consented_at');
            expect(source).not.toContain('created_at');
        });

        it('keeps HTML ad creatives in an empty-sandbox iframe', () => {
            const source = readFileSync(
                'resources/js/components/public/ad-slot.tsx',
                'utf8',
            );

            expect(source).toContain('sandbox=""');
            expect(source).toContain('referrerPolicy="no-referrer"');
        });
    },
);
