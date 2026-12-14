import { toBanglaDigits } from '@/lib/bangla';

/**
 * Turns the HTML `passwordrules` string that Laravel generates (for example
 * "minlength: 12; required: lower; required: upper;") into Bangla help text.
 */
export function describePasswordRules(rules: string): string {
    const entries = rules
        .split(';')
        .map((entry) => entry.split(':').map((part) => part.trim()));
    const minLength = entries.find(([key]) => key === 'minlength')?.[1];
    const required = new Set(
        entries.filter(([key]) => key === 'required').map(([, value]) => value),
    );
    const needs: string[] = [];

    if (required.has('upper')) {
        needs.push('ইংরেজি বড় ও ছোট হাতের অক্ষর');
    } else if (required.has('lower')) {
        needs.push('অক্ষর');
    }

    if (required.has('digit')) {
        needs.push('সংখ্যা');
    }

    if (required.has('special')) {
        needs.push('বিশেষ চিহ্ন');
    }

    const sentences: string[] = [];

    if (minLength) {
        sentences.push(
            `পাসওয়ার্ডে কমপক্ষে ${toBanglaDigits(minLength)}টি অক্ষর বা চিহ্ন থাকতে হবে।`,
        );
    }

    if (needs.length > 0) {
        sentences.push(`এতে থাকতে হবে: ${needs.join(', ')}।`);
    }

    return sentences.join(' ');
}
