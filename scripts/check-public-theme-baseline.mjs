import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const css = readFileSync(
    new URL('../resources/css/app.css', import.meta.url),
    'utf8',
);
const baseline = readFileSync(
    new URL('../docs/ui-redesign/public-theme-baseline.txt', import.meta.url),
    'utf8',
).trim();
const blocks = [...css.matchAll(/^(?::root|\.dark)\s*\{[^}]*\}/gm)].map(
    ([block]) => block,
);

if (blocks.length !== 2) {
    throw new Error(
        `Expected exactly two global theme token blocks; found ${blocks.length}.`,
    );
}

const current = createHash('sha256').update(blocks.join('\n')).digest('hex');

if (current !== baseline) {
    throw new Error(
        `The public :root/.dark theme baseline changed (expected ${baseline}, received ${current}).`,
    );
}

console.log('Public :root/.dark theme baseline is unchanged.');
