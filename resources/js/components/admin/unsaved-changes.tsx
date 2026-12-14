import { useFormContext } from '@inertiajs/react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useState,
    type ReactNode,
} from 'react';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { useT } from '@/i18n';
import { withDirtyId } from '@/lib/unsaved-changes';

type Report = (id: string, dirty: boolean) => void;

const ReportContext = createContext<Report | null>(null);

/**
 * One navigation guard for every form on a CMS page. Forms report themselves
 * with `useTrackUnsavedChanges`, so a page with many forms shows one dialog.
 */
export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
    const { t } = useT();
    const [dirtyIds, setDirtyIds] = useState<ReadonlySet<string>>(new Set());
    const report = useCallback<Report>(
        (id, dirty) => setDirtyIds((ids) => withDirtyId(ids, id, dirty)),
        [],
    );
    const { isDialogOpen, handleOpenChange, leaveWithoutSaving } =
        useUnsavedChangesGuard(dirtyIds.size > 0, true);

    return (
        <ReportContext.Provider value={report}>
            {children}
            <ConfirmDialog
                open={isDialogOpen}
                onOpenChange={handleOpenChange}
                title={t('common.unsavedTitle')}
                description={t('common.unsavedDescription')}
                cancelLabel={t('common.stayOnPage')}
                confirmLabel={t('common.leaveWithoutSaving')}
                onConfirm={leaveWithoutSaving}
            />
        </ReportContext.Provider>
    );
}

/** Pass `false` while the form is submitting. */
export function useTrackUnsavedChanges(dirty: boolean): void {
    const report = useContext(ReportContext);
    const id = useId();

    useEffect(() => {
        report?.(id, dirty);

        return () => report?.(id, false);
    }, [report, id, dirty]);
}

/**
 * Place inside an Inertia `<Form setDefaultsOnSuccess>`. `dirty` covers values
 * changed by script, which the form itself does not notice.
 */
export function TrackFormChanges({ dirty = false }: { dirty?: boolean }) {
    const form = useFormContext();

    useTrackUnsavedChanges(
        Boolean(form && !form.processing && (form.isDirty || dirty)),
    );

    return null;
}
