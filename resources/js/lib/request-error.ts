/**
 * The text to show when a request did not work. A browser reports a dropped
 * connection as an English `TypeError` ("Failed to fetch"); that must never
 * reach the screen, so it is swapped for the translated `offline` message.
 * Errors the page threw itself already carry translated text and pass through.
 */
export function requestErrorMessage(
    cause: unknown,
    fallback: string,
    offline: string,
): string {
    if (cause instanceof TypeError) {
        return offline;
    }

    return cause instanceof Error && cause.message ? cause.message : fallback;
}
