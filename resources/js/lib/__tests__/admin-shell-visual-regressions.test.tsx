import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const css = readFileSync(
    fileURLToPath(new URL('../../../css/app.css', import.meta.url)),
    'utf8',
);

const translations = vi.hoisted(() => ({
    t: (key: string) => key,
}));

vi.mock('@/i18n', () => ({
    useT: () => translations,
}));

import { StatusBadge } from '@/components/admin/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';

function declarationsFor(selector: RegExp): string {
    const match = css.match(selector);

    if (!match?.[1]) {
        throw new Error(`Could not find CSS declarations for ${selector}`);
    }

    return match[1];
}

function tokenSet(theme: 'light' | 'dark'): Map<string, string> {
    const block =
        theme === 'light'
            ? declarationsFor(/\.admin-theme\s*\{([^}]+)\}/s)
            : declarationsFor(/\.admin-theme\.dark\s*\{([^}]+)\}/s);

    return new Map(
        [...block.matchAll(/--([\w-]+):\s*(#[\da-fA-F]{6})\s*;/g)].map(
            ([, name, value]) => [name, value.toLowerCase()],
        ),
    );
}

function relativeLuminance(hex: string): number {
    const channels = hex
        .slice(1)
        .match(/.{2}/g)
        ?.map((channel) => Number.parseInt(channel, 16) / 255);

    if (!channels || channels.length !== 3) {
        throw new Error(`Invalid color token: ${hex}`);
    }

    const linear = channels.map((channel) =>
        channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4,
    );

    return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrastRatio(foreground: string, background: string): number {
    const values = [
        relativeLuminance(foreground),
        relativeLuminance(background),
    ].sort((first, second) => second - first);

    return (values[0]! + 0.05) / (values[1]! + 0.05);
}

describe('admin shell visual regressions', () => {
    it.each(['light', 'dark'] as const)(
        'keeps destructive controls and status text readable in %s mode',
        (theme) => {
            const tokens = tokenSet(theme);
            const foreground = tokens.get('admin-danger-solid-fg');
            const solidBackground = tokens.get('admin-danger-solid-bg');
            const softForeground = tokens.get('admin-danger-soft-fg');
            const softBackground = tokens.get('admin-danger-soft-bg');
            const focusRing = tokens.get('admin-danger-ring');
            const card = tokens.get('card');

            expect(foreground).toBeDefined();
            expect(solidBackground).toBeDefined();
            expect(softForeground).toBeDefined();
            expect(softBackground).toBeDefined();
            expect(focusRing).toBeDefined();
            expect(card).toBeDefined();
            expect(
                contrastRatio(foreground!, solidBackground!),
            ).toBeGreaterThanOrEqual(4.5);
            expect(
                contrastRatio(softForeground!, softBackground!),
            ).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(focusRing!, card!)).toBeGreaterThanOrEqual(3);

            const solidButton = renderToStaticMarkup(
                createElement(Button, { variant: 'destructive' }, 'Delete'),
            );
            const softButton = renderToStaticMarkup(
                createElement(
                    Button,
                    { variant: 'destructive-outline' },
                    'Remove',
                ),
            );
            const dialogTrigger = renderToStaticMarkup(
                createElement(
                    Dialog,
                    null,
                    createElement(
                        DialogTrigger,
                        { asChild: true },
                        createElement(
                            Button,
                            { variant: 'destructive' },
                            'Delete',
                        ),
                    ),
                ),
            );
            const badge = renderToStaticMarkup(
                createElement(Badge, { variant: 'destructive' }, 'Rejected'),
            );

            expect(solidButton).toContain('data-slot="button"');
            expect(solidButton).toContain('bg-destructive');
            expect(softButton).toContain('text-destructive');
            expect(dialogTrigger).toContain('data-slot="dialog-trigger"');
            expect(dialogTrigger).toContain('bg-destructive');
            expect(badge).toContain('data-slot="badge"');
            expect(css).toMatch(
                /\.admin-theme :is\(\[data-slot='button'\], button, a\)\.bg-destructive\s*\{[^}]*background-color:\s*var\(--admin-danger-solid-bg\)/s,
            );
            expect(css).toContain(
                ":is([data-slot='button'], button, a).text-destructive:hover",
            );
            expect(css).toContain(":is([data-slot='button'], button, a):is(");
        },
    );

    it('keeps each existing status badge paired with its themed status surface', () => {
        const statuses = [
            ['article', 'scheduled'],
            ['article', 'published'],
            ['article', 'archived'],
            ['comment', 'pending'],
            ['comment', 'approved'],
            ['comment', 'rejected'],
            ['comment', 'spam'],
            ['comment', 'hidden'],
        ] as const;

        for (const [kind, status] of statuses) {
            const markup = renderToStaticMarkup(
                createElement(StatusBadge, { kind, status }),
            );

            expect(markup).toContain(`data-status="${status}"`);
            expect(markup).toContain(`data-status-kind="${kind}"`);
        }

        for (const theme of ['light', 'dark'] as const) {
            const tokens = tokenSet(theme);
            const pairs = [
                ['admin-success-foreground', 'admin-success-soft'],
                ['admin-warning-foreground', 'admin-warning-soft'],
                ['admin-info-foreground', 'admin-info-soft'],
                ['admin-neutral-foreground', 'admin-neutral-soft'],
                ['admin-danger-foreground', 'admin-danger-soft'],
            ] as const;

            for (const [foregroundName, backgroundName] of pairs) {
                expect(
                    contrastRatio(
                        tokens.get(foregroundName)!,
                        tokens.get(backgroundName)!,
                    ),
                    `${theme} ${foregroundName} on ${backgroundName}`,
                ).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('keeps the mobile drawer opaque and the collapsed navigation scrollable', () => {
        for (const theme of ['light', 'dark'] as const) {
            const drawer = tokenSet(theme).get('admin-drawer-bg');

            expect(drawer).toMatch(/^#[\da-f]{6}$/);
        }

        expect(css).toMatch(
            /\[data-slot='sidebar'\]\[data-mobile='true'\]\s*\{[^}]*background:\s*var\(--admin-drawer-bg\)[^}]*opacity:\s*1/s,
        );
        expect(css).toMatch(
            /\[data-slot='sidebar'\]\[data-mobile='true'\]\s*\{[^}]*backdrop-filter:\s*none/s,
        );
        expect(css).toMatch(
            /\[data-slot='sidebar'\]\[data-collapsible='icon'\]\s*\[data-slot='sidebar-content'\]\s*\{[^}]*overflow-y:\s*auto/s,
        );
        expect(css).toMatch(
            /\[data-slot='sidebar'\]\[data-collapsible='icon'\]\s*\[data-slot='sidebar-menu-button'\]\s*\{[^}]*width:\s*2\.5rem !important[^}]*height:\s*2\.5rem !important/s,
        );
        expect(css).toContain('padding-bottom: env(safe-area-inset-bottom)');
    });

    it('uses available table width and preserves the mobile table card surface', () => {
        expect(css).toMatch(
            /\.admin-theme \.admin-data-table\s*\{[^}]*container-type:\s*inline-size/s,
        );
        expect(css).toContain('@container admin-data-table (min-width: 56rem)');
        expect(css).toMatch(
            /\.admin-theme \.admin-data-table \.admin-inset-list\s*\{[^}]*background:\s*var\(--card\)/s,
        );
    });

    it('does not restore hover fills on noninteractive admin containers', () => {
        const containerHover =
            /(?:\[data-slot=['"]card['"]\]|\[data-admin-[^\]]*(?:card|section|item|panel)[^\]]*\]|\.admin-data-table tbody tr|\.admin-inset-list\s*>\s*li)/;
        const rules = css.matchAll(/([^{}]+)\{([^{}]*)\}/gs);
        const violations = [...rules]
            .filter(([, , declarations]) => /background/.test(declarations))
            .map(([, selector]) => selector.trim())
            .filter(
                (selector) =>
                    selector.includes('.admin-theme') &&
                    selector.includes(':hover') &&
                    containerHover.test(selector),
            );

        expect(violations).toEqual([]);
    });
});
