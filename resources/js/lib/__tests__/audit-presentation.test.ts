import { describe, expect, it } from 'vitest';
import { auditActionTone } from '@/lib/audit-presentation';

describe('auditActionTone', () => {
    it('assigns the requested tone to known action verbs and leaves unknown actions neutral', () => {
        expect(auditActionTone('article.created')).toBe('success');
        expect(auditActionTone('article.updated')).toBe('info');
        expect(auditActionTone('article.removed')).toBe('danger');
        expect(auditActionTone('admin.permissions_changed')).toBe('warning');
        expect(auditActionTone('historical.unrecognized_action')).toBe(
            'neutral',
        );
    });
});
