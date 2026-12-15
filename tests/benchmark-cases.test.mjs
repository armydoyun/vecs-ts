import assert from 'node:assert/strict';
import test from 'node:test';
import * as library from '../dist/vec.js';
import { BLOCK, createCases, mulberry32 } from '../benchmarks/cases.mjs';

// Guards the benchmark harness inputs, not performance: every case must be
// deterministic, must restore its pool exactly, and must stay finite.
const cases = createCases();
const seedOf = name => [...name].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 0x01000193), 0x811c9dc5) >>> 0;

test('benchmark case names are unique and cover the required operation families', () => {
    const names = cases.map(({ name }) => name);
    assert.equal(new Set(names).size, names.length);
    for (const required of [
        'Vec3.new', 'IntVec3.from', 'IntVec3.fromArray', 'IntVec3.fromScalar', 'Quat.new', 'Mat2.new', 'Mat3.new',
        'Vec3.add (instance)', 'Vec3.add (static)', 'Vec3.dot (instance)', 'Vec3.cross (static)',
        'Vec3.normalize (instance)', 'Vec3.slerp (static)', 'IntVec3.add (static)',
        'Vec3.rotationFromQuaternion', 'Vec3.rotationFromEuler', 'IntVec3.rotationFromQuaternion',
        'IntVec3.rotationFromEuler', 'Quat.fromEuler', 'Quat.rotateVec3', 'Quat.rotationTo',
        'Mat2.mul (static)', 'Mat3.mul (instance)', 'Mat2.invert', 'Mat3.invert', 'Mat2.inversed', 'Mat3.inversed',
        'Mat3.adjugate',
    ]) {
        assert.ok(names.includes(required), required);
    }
});

for (const entry of cases) {
    test(`benchmark case "${entry.name}" is deterministic, restorable and finite`, () => {
        const make = () => entry.setup(library, mulberry32(seedOf(entry.name)));
        const first = make();
        const pristine = first.digest();
        assert.equal(make().digest(), pristine, 'same seed gives the same inputs and results');
        first.restore();
        assert.ok(Number.isFinite(first.run()), 'timed block result is finite');
        first.restore();
        assert.equal(first.digest(), pristine, 'restore returns every pool element to its initial value');
        assert.equal(BLOCK, 1024);
    });
}
