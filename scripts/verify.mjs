import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'vecs-ts-verify-'));
const packageDir = join(work, 'package');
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
    mkdirSync(join(packageDir, 'benchmarks'));
    mkdirSync(join(packageDir, 'benchmarks/results/recovery-04b'), { recursive: true });
    for (const file of ['cases.mjs', 'stats.mjs']) {
        copyFileSync(join(root, 'benchmarks', file), join(packageDir, 'benchmarks', file));
    }
    const archiveDir = join(root, 'benchmarks/results/recovery-04b');
    for (const file of readdirSync(archiveDir).filter(name => name.endsWith('.json'))) {
        copyFileSync(join(archiveDir, file), join(packageDir, 'benchmarks/results/recovery-04b', file));
    }
    const passingTests = [
        'baseline.test.mjs',
        'vector-arithmetic.test.mjs',
        'vec3-slerp.test.mjs',
        'quat-rotation-to.test.mjs',
        'rotation-contracts.test.mjs',
        'vector-contracts.test.mjs',
        'matrix-contracts.test.mjs',
        'module-initialization.test.mjs',
        'performance-contracts.test.mjs',
        'benchmark-cases.test.mjs',
        'benchmark-archive.test.mjs',
    ];
    for (const file of [...passingTests, 'known-bugs.test.mjs', 'package-entry.mjs']) {
        copyFileSync(join(root, 'tests', file), join(packageDir, 'tests', file));
    }
    check('Passing regression tests', ['--test', ...passingTests.map(file => join(packageDir, 'tests', file))]);
    check('Known defect verifier tests', ['--test', 'tests/known-defect-verifier.test.mjs']);
    check('Known defect cases', ['scripts/verify-known-defects.mjs', join(packageDir, 'tests/known-bugs.test.mjs')]);

    for (const [label, target] of [['temporary build', packageDir], ['tracked distribution', root]]) {
        const consumer = join(work, label);
        mkdirSync(join(consumer, 'node_modules'), { recursive: true });
        symlinkSync(target, join(consumer, 'node_modules/vecs-ts'), 'junction');
        for (const file of ['package-entry.mjs', 'package-consumer.mts']) {
            copyFileSync(join(root, 'tests', file), join(consumer, file));
        }
        check(`Consumer Node ESM (${label})`, ['package-entry.mjs'], { cwd: consumer });
        check(`Consumer NodeNext declarations (${label})`, [
            tsc, '--module', 'NodeNext', '--strict', '--noEmit', 'package-consumer.mts',
        ], { cwd: consumer });
    }

    check('Source NodeNext strict typecheck', [
        tsc, '-p', 'tsconfig.json', '--module', 'NodeNext', '--noEmit', '--strict', '--pretty', 'false',
    ]);
} finally {
    rmSync(work, { recursive: true, force: true });
}
