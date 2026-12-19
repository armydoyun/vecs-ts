import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('./package-entry.mjs', import.meta.url));
for (const file of [
    'vec.js', 'mat.js',
    'vec2.js', 'vec3.js', 'vec4.js', 'int-vec2.js', 'int-vec3.js', 'int-vec4.js',
    'quat.js', 'mat2.js', 'mat3.js', 'mat4.js', 'rotation-matrix.js',
]) {
    test(`dist/${file} initializes as the first library module in a fresh process`, () => {
        const first = new URL(`../dist/${file}`, import.meta.url).href;
        const result = spawnSync(process.execPath, [fixture, first], { encoding: 'utf8' });
        if (result.error) throw result.error;
        assert.equal(result.status, 0, result.stderr || result.signal);
    });
}
