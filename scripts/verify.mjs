import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'vecs-ts-verify-'));
const packageDir = join(work, 'package');
const consumer = join(work, 'consumer');
const tsc = join(root, 'node_modules/typescript/bin/tsc');

function check(label, args, options = {}) {
    console.log(`\n${label}`);
    const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', ...options });
    if (result.error) {
        throw result.error;
    }
    if (result.status !== 0) {
        throw new Error(`${label} exited with ${result.signal ?? result.status}`);
    }
}

try {
    check('TypeScript build', [tsc, '-p', 'tsconfig.json', '--outDir', join(packageDir, 'dist')]);
    const javascriptFiles = dir => readdirSync(dir).filter(file => file.endsWith('.js')).sort();
    const builtDist = join(packageDir, 'dist');
    const trackedDist = join(root, 'dist');
    const builtFiles = javascriptFiles(builtDist);
    assert.deepEqual(javascriptFiles(trackedDist), builtFiles, 'dist JavaScript file list');
    for (const file of builtFiles) {
        assert.ok(readFileSync(join(trackedDist, file)).equals(readFileSync(join(builtDist, file))),
            `dist/${file} differs from the TypeScript build`);
    }

    console.log('Distribution JavaScript matches the TypeScript build');

    copyFileSync(join(root, 'package.json'), join(packageDir, 'package.json'));
    mkdirSync(join(packageDir, 'tests'));
    const passingTests = [
        'baseline.test.mjs',
        'vector-arithmetic.test.mjs',
        'vec3-slerp.test.mjs',
        'quat-rotation-to.test.mjs',
        'rotation-contracts.test.mjs',
        'vector-contracts.test.mjs',
        'matrix-contracts.test.mjs',
    ];
    for (const file of [...passingTests, 'known-bugs.test.mjs']) {
        copyFileSync(join(root, 'tests', file), join(packageDir, 'tests', file));
    }
    check('Passing regression tests', ['--test', ...passingTests.map(file => join(packageDir, 'tests', file))]);
    check('Known defect verifier tests', ['--test', 'tests/known-defect-verifier.test.mjs']);
    check('Known defect cases', ['scripts/verify-known-defects.mjs', join(packageDir, 'tests/known-bugs.test.mjs')]);

    mkdirSync(join(consumer, 'node_modules'), { recursive: true });
    symlinkSync(packageDir, join(consumer, 'node_modules/vecs-ts'), 'junction');
    for (const file of ['package-entry.mjs', 'package-consumer.mts']) {
        copyFileSync(join(root, 'tests', file), join(consumer, file));
    }
    check('Consumer Node ESM', ['package-entry.mjs'], { cwd: consumer });
    check('Consumer NodeNext declarations', [
        tsc, '--module', 'NodeNext', '--strict', '--noEmit', 'package-consumer.mts',
    ], { cwd: consumer });

    // Compare the full diagnostic so additional errors or a resolved defect surface.
    const source = spawnSync(process.execPath, [
        tsc, '-p', 'tsconfig.json', '--module', 'NodeNext', '--noEmit', '--strict', '--pretty', 'false',
    ], { cwd: root, encoding: 'utf8' });
    const expectedDiagnostic = "src/mat3.ts(1,27): error TS2835: Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './mat.js'?";
    console.log('\nSource NodeNext diagnostic');
    process.stdout.write(source.stdout ?? '');
    process.stderr.write(source.stderr ?? '');
    if (source.error || source.status !== 2 || source.stdout.trim() !== expectedDiagnostic || source.stderr !== '') {
        throw new Error('Unexpected NodeNext source check result.', { cause: source.error });
    }
    console.log('Matched the registered source compatibility diagnostic.');
} finally {
    rmSync(work, { recursive: true, force: true });
}
