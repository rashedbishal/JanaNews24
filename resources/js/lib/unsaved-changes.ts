/** Adds or removes one id, returning the same set when nothing changes. */
export function withDirtyId(
    ids: ReadonlySet<string>,
    id: string,
    dirty: boolean,
): ReadonlySet<string> {
    if (ids.has(id) === dirty) {
        return ids;
    }

    const next = new Set(ids);

    if (dirty) {
        next.add(id);
    } else {
        next.delete(id);
    }

    return next;
}

/** Compares two optional timestamps by the moment they name, not their spelling. */
export function sameInstant(
    left: string | null,
    right: string | null,
): boolean {
    if (!left || !right) {
        return !left && !right;
    }

    return Date.parse(left) === Date.parse(right);
}
