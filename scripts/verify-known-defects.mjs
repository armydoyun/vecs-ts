import { spawnSync } from 'node:child_process';
import { writeSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export async function verifyKnownDefects(events, defects, file) {
    const byName = new Map(defects.map(defect => [defect.name, defect]));
    if (byName.size !== defects.length || new Set(defects.map(defect => defect.id)).size !== defects.length) {
        throw new Error('Known defect names and IDs must be unique.');
    }

    const seen = new Set();
    const matched = [];
    const problems = [];
    const summaries = [];
    for await (const { type, data } of events) {
        if (type === 'test:summary') {
            summaries.push(data);
        }
        if (type !== 'test:pass' && type !== 'test:fail') {
            continue;
        }
        const { name, details, nesting } = data;
        const defect = byName.get(name);
        if (data.file !== file || nesting !== 0 || !defect || seen.has(name)) {
            problems.push(`Unexpected test result: ${name} (${details.error?.message ?? type})`);
            continue;
        }
        seen.add(name);
        if (Object.hasOwn(data, 'skip') || Object.hasOwn(data, 'todo')) {
            problems.push(`${defect.id} skipped or marked todo: ${name}`);
            continue;
        }
        if (type === 'test:pass') {
            problems.push(`${defect.id} unexpectedly passed: ${name}`);
            continue;
        }

        const { error } = details;
        const cause = error?.cause;
        if (error?.failureType !== 'testCodeFailure' || cause?.code !== 'ERR_ASSERTION' ||
            !Object.entries(defect.assertion).every(([key, expected]) => isDeepStrictEqual(cause[key], expected))) {
            problems.push(`${defect.id} unexpected failure: ${name}: ${cause?.message ?? error?.message}`);
            continue;
        }
        matched.push(defect);
    }

    for (const defect of defects) {
        if (!seen.has(defect.name)) {
            problems.push(`${defect.id} missing: ${defect.name}`);
        }
    }
    const summary = summaries.find(result => result.file === undefined);
    const expectedFailure = defects.length > 0;
    if (!summary || summary.success !== !expectedFailure ||
        summary.counts.tests !== defects.length || summary.counts.failed !== defects.length ||
        summary.counts.cancelled || summary.counts.skipped || summary.counts.todo || summary.counts.suites) {
        problems.push('Test runner summary does not match the registered outcomes.');
    }
    return { matched, problems };
}

async function runWorker(file) {
    const { run } = await import('node:test');
    const { knownDefects } = await import('./known-defects.mjs');
    const events = run({ files: [file], isolation: 'none', timeout: 30_000 });
    const { matched, problems } = await verifyKnownDefects(events, knownDefects, file);
    for (const { id, name } of matched) {
        console.log(`Matched ${id}: ${name}`);
    }
    for (const problem of problems) {
        console.error(problem);
    }
    if (problems.length) {
        process.exitCode = 1;
    } else {
        writeSync(3, 'verified\n');
    }
}

const script = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === script) {
    if (process.argv[2] === '--worker') {
        await runWorker(process.argv[3]);
    } else {
        const file = resolve(process.argv[2] ?? 'tests/known-bugs.test.mjs');
        const env = { ...process.env };
        delete env.NODE_TEST_CONTEXT;
        // The test runner can merge a child crash into existing assertion failures.
        // Own this process directly and require both normal drain and zero status.
        const worker = spawnSync(process.execPath, [script, '--worker', file], {
            env,
            stdio: ['ignore', 'inherit', 'inherit', 'pipe'],
            encoding: 'utf8',
            timeout: 35_000,
        });
        if (worker.error || worker.status !== 0 || worker.output?.[3] !== 'verified\n') {
            console.error(`Known defect worker did not complete successfully (${worker.error?.message ?? worker.signal ?? worker.status}).`);
            process.exitCode = 1;
        }
    }
}
