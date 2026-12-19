import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
    copyFileSync, cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brokenRelativeLinks, inspectManifest, inspectPackageFiles } from './package-contract.mjs';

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
    // Both the JavaScript and the declaration files of the tracked dist/ must be reproducible.
    const distFiles = (dir, extension) => readdirSync(dir)
        .filter(file => file.endsWith(extension) && (extension !== '.js' || !file.endsWith('.d.ts'))).sort();
    const builtDist = join(packageDir, 'dist');
    const trackedDist = join(root, 'dist');
    assert.deepEqual(readdirSync(trackedDist).sort(), readdirSync(builtDist).sort(), 'dist file list');
    for (const [kind, extension] of [['JavaScript', '.js'], ['declaration', '.d.ts']]) {
        const builtFiles = distFiles(builtDist, extension);
        assert.ok(builtFiles.length > 0, `built dist ${kind} files`);
        assert.deepEqual(distFiles(trackedDist, extension), builtFiles, `dist ${kind} file list`);
        for (const file of builtFiles) {
            assert.ok(readFileSync(join(trackedDist, file)).equals(readFileSync(join(builtDist, file))),
                `dist/${file} differs from the TypeScript build`);
        }
    }

    console.log('Distribution JavaScript and declarations match the TypeScript build');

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
        'quat-conjugate-inverse.test.mjs',
        'rotation-contracts.test.mjs',
        'vector-contracts.test.mjs',
        'vector-angle.test.mjs',
        'vector-equality.test.mjs',
        'matrix-contracts.test.mjs',
        'matrix-inverse-stability.test.mjs',
        'mat4.test.mjs',
        'matrix-vector.test.mjs',
        'matrix-transform.test.mjs',
        'transform-factories.test.mjs',
        'rotation-factories.test.mjs',
        'trs-factories.test.mjs',
        'mat4-lookat.test.mjs',
        'module-initialization.test.mjs',
        'performance-contracts.test.mjs',
        'benchmark-cases.test.mjs',
        'benchmark-archive.test.mjs',
        'package-contract.test.mjs',
    ];
    cpSync(join(root, 'src'), join(packageDir, 'src'), { recursive: true });
    mkdirSync(join(packageDir, 'scripts'));
    copyFileSync(join(root, 'scripts/package-contract.mjs'), join(packageDir, 'scripts/package-contract.mjs'));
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

    // The real package: pack the repository, inspect the tarball and install it into an unrelated project.
    const packDir = join(work, 'pack');
    mkdirSync(packDir);
    const npmEnv = { ...process.env, npm_config_cache: join(work, 'npm-cache'), npm_config_update_notifier: 'false' };
    const npm = (args, options) => {
        console.log(`\nnpm ${args.join(' ')}`);
        const result = spawnSync('npm', args, { encoding: 'utf8', env: npmEnv, shell: process.platform === 'win32', ...options });
        if (result.error) {
            throw result.error;
        }
        if (result.status !== 0) {
            process.stderr.write(result.stderr ?? '');
            throw new Error(`npm ${args[0]} exited with ${result.signal ?? result.status}`);
        }
        return result.stdout;
    };
    const [packed] = JSON.parse(npm(['pack', '--json', '--ignore-scripts', '--pack-destination', packDir], { cwd: root }));
    const tarball = join(packDir, packed.filename);
    const tarballFiles = packed.files.map(file => file.path).sort();
    const trackedSource = readdirSync(join(root, 'src')).filter(file => file.endsWith('.ts')).sort();
    const problems = [
        ...inspectManifest(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))),
        ...inspectPackageFiles(tarballFiles, { dist: readdirSync(trackedDist).sort(), src: trackedSource }),
    ];
    for (const file of ['README.md', 'docs/CONTRACTS.md']) {
        problems.push(...brokenRelativeLinks(file, readFileSync(join(root, file), 'utf8'), new Set(tarballFiles)));
    }
    assert.deepEqual(problems, [], `package contents:\n${problems.join('\n')}`);
    console.log(`Tarball ${packed.filename}: ${tarballFiles.length} files, ${packed.size} bytes packed, `
        + `${packed.unpackedSize} bytes unpacked`);

    const installed = join(work, 'installed-consumer');
    mkdirSync(installed);
    writeFileSync(join(installed, 'package.json'), '{"name":"vecs-ts-consumer","private":true,"type":"module"}\n');
    npm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', tarball], { cwd: installed });
    const installedPackage = join(installed, 'node_modules/vecs-ts');
    assert.ok(!lstatSync(installedPackage).isSymbolicLink(), 'the consumer must hold a real installed copy');
    assert.deepEqual(readdirSync(join(installed, 'node_modules')).filter(name => !name.startsWith('.')), ['vecs-ts'], 'no other packages installed');
    for (const file of ['package-entry.mjs', 'package-readme.mjs', 'package-consumer.mts']) {
        copyFileSync(join(root, 'tests', file), join(installed, file));
    }
    check('Installed package Node ESM', ['package-entry.mjs'], { cwd: installed });
    check('Installed package README examples', ['package-readme.mjs'], { cwd: installed });
    check('Installed package NodeNext declarations', [
        tsc, '--module', 'NodeNext', '--strict', '--noEmit', 'package-consumer.mts',
    ], { cwd: installed });
    // Type resolution only: this does not run a browser bundler.
    check('Installed package Bundler declarations', [
        tsc, '--module', 'ESNext', '--moduleResolution', 'Bundler', '--target', 'ES2020', '--strict', '--noEmit',
        'package-consumer.mts',
    ], { cwd: installed });

    check('Source NodeNext strict typecheck', [
        tsc, '-p', 'tsconfig.json', '--module', 'NodeNext', '--noEmit', '--strict', '--pretty', 'false',
    ]);
} finally {
    rmSync(work, { recursive: true, force: true });
}
