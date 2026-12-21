import { describe, expect, it } from 'vitest';

const auditEnabled = process.env.RUN_AUDIT_TESTS === '1';

describe.skipIf(!auditEnabled)('Chunk 57 audit gate', () => {
    it('allows gated frontend audit tests only in audit mode', () => {
        expect(process.env.RUN_AUDIT_TESTS).toBe('1');
    });
});
