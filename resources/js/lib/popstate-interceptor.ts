type Interceptor = (event: PopStateEvent) => void;

const interceptors = new Set<Interceptor>();

/**
 * Lets code see browser Back and Forward before the Inertia router does, and
 * stop it with `stopImmediatePropagation`. Window listeners run in the order
 * they were added, so this must be installed before the app is created.
 */
export function installPopstateInterceptor(target: EventTarget = window): void {
    target.addEventListener('popstate', (event) => {
        interceptors.forEach((interceptor) =>
            interceptor(event as PopStateEvent),
        );
    });
}

/** Returns a function that removes the interceptor. */
export function interceptPopstate(interceptor: Interceptor): () => void {
    interceptors.add(interceptor);

    return () => {
        interceptors.delete(interceptor);
    };
}
