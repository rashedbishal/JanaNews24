/** Laravel's CSRF token, for requests made with `fetch` rather than Inertia. */
export function csrfToken(): string | undefined {
    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith('XSRF-TOKEN='));

    return cookie
        ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length))
        : undefined;
}
