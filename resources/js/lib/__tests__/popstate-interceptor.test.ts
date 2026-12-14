import { describe, expect, it, vi } from 'vitest';
import {
    installPopstateInterceptor,
    interceptPopstate,
} from '../popstate-interceptor';

describe('popstate interceptor', () => {
    it('can stop listeners added after installation, until removed', () => {
        const target = new EventTarget();
        const router = vi.fn();
        installPopstateInterceptor(target);
        target.addEventListener('popstate', router);

        const remove = interceptPopstate((event) =>
            event.stopImmediatePropagation(),
        );
        target.dispatchEvent(new Event('popstate'));
        expect(router).not.toHaveBeenCalled();

        remove();
        target.dispatchEvent(new Event('popstate'));
        expect(router).toHaveBeenCalledOnce();
    });
});
