export type AuditActionTone =
    | 'success'
    | 'info'
    | 'danger'
    | 'warning'
    | 'neutral';

export function auditActionTone(action: string): AuditActionTone {
    const normalized = action.toLowerCase();

    if (/permission|security|password|login|grant|revoke/.test(normalized)) {
        return 'warning';
    }

    if (/created|posted|published/.test(normalized)) {
        return 'success';
    }

    if (/updated/.test(normalized)) {
        return 'info';
    }

    if (/deleted|removed/.test(normalized)) {
        return 'danger';
    }

    return 'neutral';
}
