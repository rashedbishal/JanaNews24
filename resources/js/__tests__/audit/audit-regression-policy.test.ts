import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('frontend audit regression suite policy', () => {
    it('runs deterministic audit regressions without the audit gate', () => {
        const source = readFileSync(
            'resources/js/__tests__/audit/content-crud.test.tsx',
            'utf8',
        );

        expect(source).not.toContain('RUN_AUDIT_TESTS');
        expect(source).not.toContain('skipIf');
    });
});
