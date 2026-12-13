import { describe, expect, it } from 'vitest';
import {
    serializeSnapshot,
    shouldBlockHistoryNavigation,
    shouldBlockVisit,
    snapshotsDiffer,
} from '@/hooks/use-unsaved-changes-guard';

type Visit = Parameters<typeof shouldBlockVisit>[0];

function visit(overrides: Partial<Visit> = {}): Visit {
    return {
        url: new URL('http://localhost/admin/articles'),
        method: 'get',
        only: [],
        except: [],
        async: false,
        prefetch: false,
        ...overrides,
    };
}

describe('unsaved changes guard helpers', () => {
    it('compares saved draft snapshots deeply, including field types and reverts', () => {
        const saved = serializeSnapshot({
            title: 'Headline',
            priority: 1,
            body: { type: 'doc', content: [] },
        });

        expect(
            snapshotsDiffer(
                serializeSnapshot({
                    body: { content: [], type: 'doc' },
                    priority: 1,
                    title: 'Headline',
                }),
                saved,
            ),
        ).toBe(false);
        expect(
            snapshotsDiffer(
                serializeSnapshot({
                    title: 'Edited',
                    priority: 1,
                    body: { type: 'doc', content: [] },
                }),
                saved,
            ),
        ).toBe(true);
        expect(
            snapshotsDiffer(
                serializeSnapshot({
                    title: 'Headline',
                    priority: '1',
                    body: { type: 'doc', content: [] },
                }),
                saved,
            ),
        ).toBe(true);

        const savedAfterEdit = serializeSnapshot({
            title: 'Edited',
            priority: 1,
            body: { type: 'doc', content: [] },
        });
        expect(snapshotsDiffer(savedAfterEdit, savedAfterEdit)).toBe(false);
        expect(
            snapshotsDiffer(
                serializeSnapshot({
                    title: 'Headline',
                    priority: 1,
                    body: { type: 'doc', content: [] },
                }),
                saved,
            ),
        ).toBe(false);
    });

    it('blocks only dirty full-page GET visits to a different path', () => {
        const currentUrl = 'http://localhost/admin/articles/create';

        expect(
            shouldBlockVisit(
                visit({ url: new URL('http://localhost/admin/articles') }),
                currentUrl,
                true,
            ),
        ).toBe(true);
        expect(
            shouldBlockVisit(
                visit({ url: new URL('http://localhost/admin/articles') }),
                currentUrl,
                false,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL(
                        'http://localhost/admin/articles/create?page=2',
                    ),
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL('http://localhost/admin/articles'),
                    method: 'post',
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL('http://localhost/admin/articles'),
                    only: ['notifications'],
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL('http://localhost/admin/articles'),
                    except: ['notifications'],
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL('http://localhost/admin/articles'),
                    async: true,
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockVisit(
                visit({
                    url: new URL('http://localhost/admin/articles'),
                    prefetch: true,
                }),
                currentUrl,
                true,
            ),
        ).toBe(false);
    });

    it('blocks browser history navigation to a different path only while dirty', () => {
        expect(
            shouldBlockHistoryNavigation(
                'http://localhost/admin/articles/create',
                'http://localhost/admin/articles',
                true,
            ),
        ).toBe(true);
        expect(
            shouldBlockHistoryNavigation(
                'http://localhost/admin/articles/create',
                'http://localhost/admin/articles/create?tab=history',
                true,
            ),
        ).toBe(false);
        expect(
            shouldBlockHistoryNavigation(
                'http://localhost/admin/articles/create',
                'http://localhost/admin/articles',
                false,
            ),
        ).toBe(false);
    });
});
