import { describe, expect, it } from 'vitest';
import { layoutArea } from '@/lib/layout-area';

describe('layoutArea', () => {
    it.each([
        ['public/home', 'public'],
        ['reader/login', 'public'],
        ['public/errors/404', 'none'],
        ['admin/auth/login', 'auth'],
        ['admin/articles/index', 'admin'],
        ['welcome', 'app'],
    ])('%s uses the %s layout', (page, area) => {
        expect(layoutArea(page)).toBe(area);
    });
});
