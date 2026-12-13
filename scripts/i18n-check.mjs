import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const scopes = [
    'resources/js/pages/admin',
    'resources/js/layouts/admin-layout.tsx',
    'resources/js/components/admin',
];
const bengali = /[\u0980-\u09ff]/u;
const violations = [];

async function visit(filePath) {
    const entries = await readdir(filePath, { withFileTypes: true }).catch(
        () => null,
    );

    if (entries) {
        await Promise.all(
            entries.map((entry) => visit(path.join(filePath, entry.name))),
        );

        return;
    }

    const source = await readFile(filePath, 'utf8');

    if (bengali.test(source)) {
        violations.push(filePath);
    }
}

for (const scope of scopes) {
    await visit(scope);
}

if (violations.length > 0) {
    console.error(
        `Bengali text found outside the i18n dictionaries:\n${violations.join('\n')}`,
    );
    process.exitCode = 1;
} else {
    console.log('Admin UI contains no hard-coded Bengali text.');
}
