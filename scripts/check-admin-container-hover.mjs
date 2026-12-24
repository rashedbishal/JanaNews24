import { readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const roots = [
    resolve(root, 'resources/js/pages/admin'),
    resolve(root, 'resources/js/components/admin'),
];
const allowlist = JSON.parse(
    readFileSync(resolve(root, 'scripts/admin-hover-allowlist.json'), 'utf8'),
);
const observedAllowlist = new Set();
const violations = [];

function sourceFiles(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = resolve(directory, entry.name);

        if (entry.isDirectory()) {
            return sourceFiles(path);
        }

        return /\.(?:tsx|jsx)$/.test(entry.name) ? [path] : [];
    });
}

for (const file of roots.flatMap(sourceFiles)) {
    const source = readFileSync(file, 'utf8');
    const pattern = /\b(?:hover|group-hover):[a-z0-9_./[\]-]+/gi;
    const path = relative(root, file).replaceAll('\\', '/');

    for (const match of source.matchAll(pattern)) {
        const line = source.slice(0, match.index).split('\n').length;
        const key = `${path}:${line}`;

        if (typeof allowlist[key] !== 'string') {
            violations.push(`${key}: ${match[0]}`);
        } else {
            observedAllowlist.add(key);
        }
    }
}

const staleEntries = Object.keys(allowlist).filter(
    (entry) => !observedAllowlist.has(entry),
);

if (violations.length || staleEntries.length) {
    console.error('Admin hover lint failed.');

    for (const violation of violations) {
        console.error(`  Unreviewed hover: ${violation}`);
    }

    for (const entry of staleEntries) {
        console.error(`  Stale allowlist entry: ${entry}`);
    }

    process.exitCode = 1;
} else {
    console.log(
        `Admin hover lint passed (${observedAllowlist.size} reviewed interactive controls).`,
    );
}
