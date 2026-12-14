import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import type { PendingVisit } from '@inertiajs/core';
import { interceptPopstate } from '@/lib/popstate-interceptor';

type GuardedVisit = Pick<
    PendingVisit,
    'url' | 'method' | 'only' | 'except' | 'async' | 'prefetch'
>;

type PendingNavigation =
    | { kind: 'visit'; visit: PendingVisit }
    | { kind: 'history' };

function normalizeSnapshot(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(normalizeSnapshot);
    }

    if (typeof value !== 'object' || value === null) {
        return value;
    }

    return Object.fromEntries(
        Object.entries(value)
            .sort(([left], [right]) =>
                left < right ? -1 : left > right ? 1 : 0,
            )
            .map(([key, child]) => [key, normalizeSnapshot(child)]),
    );
}

export function serializeSnapshot(value: unknown): string {
    return JSON.stringify(normalizeSnapshot(value)) ?? 'undefined';
}

export function snapshotsDiffer(current: string, saved: string): boolean {
    return current !== saved;
}

export function shouldBlockVisit(
    visit: GuardedVisit,
    currentUrl: string | URL,
    isDirty: boolean,
): boolean {
    if (
        !isDirty ||
        visit.method.toLowerCase() !== 'get' ||
        visit.async ||
        visit.prefetch ||
        visit.only.length > 0 ||
        visit.except.length > 0
    ) {
        return false;
    }

    return new URL(visit.url).pathname !== new URL(currentUrl).pathname;
}

export function shouldBlockHistoryNavigation(
    currentUrl: string,
    targetUrl: string,
    isDirty: boolean,
): boolean {
    return (
        isDirty && new URL(targetUrl).pathname !== new URL(currentUrl).pathname
    );
}

export function useUnsavedChangesGuard(isDirty: boolean, enabled: boolean) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const pendingNavigation = useRef<PendingNavigation | null>(null);
    const allowNextVisit = useRef(false);
    const allowNextPopstate = useRef(false);
    const leavingPage = useRef(false);

    useEffect(() => {
        if (!isDirty || !enabled) {
            pendingNavigation.current = null;
            setIsDialogOpen(false);

            return;
        }

        let currentHistoryEntry = {
            url: window.location.href,
            state: window.history.state,
        };

        const removeBefore = router.on('before', (event) => {
            if (allowNextVisit.current) {
                allowNextVisit.current = false;

                return;
            }

            const visit = event.detail.visit;

            if (!shouldBlockVisit(visit, window.location.href, isDirty)) {
                return;
            }

            event.preventDefault();
            pendingNavigation.current = { kind: 'visit', visit };
            setIsDialogOpen(true);
        });

        const removeNavigate = router.on('navigate', () => {
            currentHistoryEntry = {
                url: window.location.href,
                state: window.history.state,
            };
        });

        function handlePopstate(event: PopStateEvent): void {
            if (allowNextPopstate.current) {
                allowNextPopstate.current = false;
                leavingPage.current = false;
                currentHistoryEntry = {
                    url: window.location.href,
                    state: event.state,
                };

                return;
            }

            const targetUrl = window.location.href;

            if (
                !shouldBlockHistoryNavigation(
                    currentHistoryEntry.url,
                    targetUrl,
                    isDirty,
                )
            ) {
                currentHistoryEntry = {
                    url: targetUrl,
                    state: event.state,
                };

                return;
            }

            event.stopImmediatePropagation();
            window.history.pushState(
                currentHistoryEntry.state,
                '',
                currentHistoryEntry.url,
            );
            pendingNavigation.current = { kind: 'history' };
            setIsDialogOpen(true);
        }

        function warnBeforeUnload(event: BeforeUnloadEvent): void {
            if (leavingPage.current) {
                return;
            }

            event.preventDefault();
            event.returnValue = '';
        }

        const removePopstate = interceptPopstate(handlePopstate);
        window.addEventListener('beforeunload', warnBeforeUnload);

        return () => {
            removeBefore();
            removeNavigate();
            removePopstate();
            window.removeEventListener('beforeunload', warnBeforeUnload);
        };
    }, [enabled, isDirty]);

    function handleOpenChange(open: boolean): void {
        setIsDialogOpen(open);

        if (!open) {
            pendingNavigation.current = null;
        }
    }

    function leaveWithoutSaving(): void {
        const pending = pendingNavigation.current;
        pendingNavigation.current = null;
        setIsDialogOpen(false);

        if (!pending) {
            return;
        }

        if (pending.kind === 'visit') {
            allowNextVisit.current = true;
            router.visit(pending.visit.url, pending.visit);

            return;
        }

        leavingPage.current = true;
        allowNextPopstate.current = true;
        window.history.back();
    }

    return {
        isDialogOpen,
        handleOpenChange,
        leaveWithoutSaving,
    };
}
