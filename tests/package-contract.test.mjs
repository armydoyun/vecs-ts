import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { brokenRelativeLinks, inspectManifest, inspectPackageFiles } from '../scripts/package-contract.mjs';

const root = new URL('../', import.meta.url);
const listing = path => readdirSync(fileURLToPath(new URL(path, root))).sort();
const expected = { dist: listing('dist'), src: listing('src').filter(file => file.endsWith('.ts')) };
const complete = [
    'package.json', 'README.md', 'tsconfig.json', 'docs/CONTRACTS.md',
    ...expected.dist.map(file => `dist/${file}`), ...expected.src.map(file => `src/${file}`),
];

test('accepts the intended package contents and an owner-approved licence file', () => {
    assert.deepEqual(inspectPackageFiles(complete, expected), []);
    assert.deepEqual(inspectPackageFiles([...complete, 'LICENSE'], expected), []);
});

test('rejects missing required files', () => {
    for (const file of ['dist/vec.js', 'dist/vec3.d.ts', 'src/vec3.ts', 'README.md', 'tsconfig.json', 'docs/CONTRACTS.md']) {
        const problems = inspectPackageFiles(complete.filter(path => path !== file), expected);
        assert.deepEqual(problems, [`missing required file: ${file}`]);
    }
});

test('rejects development files', () => {
    for (const file of ['tests/baseline.test.mjs', 'benchmarks/run.mjs', 'benchmarks/results/recovery-04b/a-a-control.json',
        'scripts/verify.mjs', '.github/workflows/ci.yml', 'AGENTS.md', 'package-lock.json', 'vecs-ts-1.6.0.tgz']) {
        assert.deepEqual(inspectPackageFiles([...complete, file], expected), [`forbidden development file: ${file}`]);
    }
});

test('rejects unlisted files', () => {
    assert.deepEqual(inspectPackageFiles([...complete, 'dist/extra.js'], expected), ['unexpected file: dist/extra.js']);
});

test('checks that packaged Markdown links resolve inside the package', () => {
    const present = new Set(complete);
    assert.deepEqual(brokenRelativeLinks('README.md', '[a](docs/CONTRACTS.md#x) [b](https://x.test) [c](#top)', present), []);
    assert.equal(brokenRelativeLinks('README.md', '[a](docs/design/RECOVERY-03A.md)', present).length, 1);
    assert.equal(brokenRelativeLinks('docs/CONTRACTS.md', '[a](../tests/x.mjs)', present).length, 1);
});

test('keeps the ESM entry points and rejects exports and runtime dependencies', () => {
    const manifest = { type: 'module', main: 'dist/vec.js', types: 'dist/vec.d.ts' };
    assert.deepEqual(inspectManifest(manifest), []);
    assert.equal(inspectManifest({ ...manifest, exports: './dist/vec.js' }).length, 1);
    assert.equal(inspectManifest({ ...manifest, dependencies: { left: '1.0.0' } }).length, 1);
    assert.equal(inspectManifest({ ...manifest, main: 'dist/other.js' }).length, 1);
});
