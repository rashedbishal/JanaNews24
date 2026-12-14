import { describe, expect, it } from 'vitest';
import { describePasswordRules } from '@/lib/password-rules';

describe('describePasswordRules', () => {
    it('describes the minimum length in Bangla', () => {
        expect(describePasswordRules('minlength: 8;')).toBe(
            'পাসওয়ার্ডে কমপক্ষে ৮টি অক্ষর বা চিহ্ন থাকতে হবে।',
        );
    });

    it('lists the production character requirements', () => {
        const text = describePasswordRules(
            'minlength: 12; required: lower; required: upper; required: digit; required: special;',
        );

        expect(text).toContain('১২টি');
        expect(text).toContain('ইংরেজি বড় ও ছোট হাতের অক্ষর, সংখ্যা, বিশেষ চিহ্ন');
        expect(text).not.toContain('required');
    });
});
