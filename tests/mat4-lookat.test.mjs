import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4, Vec3, Vec4, IntVec3 } from '../dist/vec.js';

// EXPANSION-04A: Mat4.lookAt(eye, target, up), the right-handed world → view matrix (policy A: reject |u0 × z| <= 1e-8).
// The reference never calls lookAt or any product vector/matrix code: it builds an orthonormal basis by Gram–Schmidt
// (project up onto the plane perpendicular to the viewing direction), then rows are the camera axes and the last column is
// −dot(axis, eye). Row-major flat arrays, column-vector application, view +X right, +Y up, −Z forward.

const MAX = Number.MAX_VALUE;
const MIN = Number.MIN_VALUE;
const LIMIT = 1e-8;

// ---- independent reference ----

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const unit = (a) => scale(a, 1 / Math.sqrt(dot(a, a)));
const crossRef = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Exact power of two close to the largest magnitude, so that rescaled arithmetic neither overflows nor underflows. */
const powerOfTwo = (values) => {
    const largest = Math.max(...values.map(Math.abs));
    return largest === 0 ? 1 : 2 ** Math.min(1023, Math.max(-1000, Math.floor(Math.log2(largest))));
};

/**
 * Gram–Schmidt camera frame. Eye and target share one exact power-of-two rescale and up has its own (only directions matter for up),
 * so the plain-double reference stays in range for extreme inputs; `size` is returned to scale the translation back.
 */
function referenceFrame(e, t, u) {
    const size = powerOfTwo([...e, ...t]);
    const eye = scale(e, 1 / size), target = scale(t, 1 / size);
    const back = unit(sub(eye, target));
    const upUnit = unit(scale(u, 1 / powerOfTwo(u)));
    const y = unit(sub(upUnit, scale(back, dot(upUnit, back))));    // remove the component along the viewing axis
    const x = unit(crossRef(y, back));                              // right-handed: x = y × z
    return { x, y, z: back, eye, size };
}
const referenceMatrix = (e, t, u) => {
    const f = referenceFrame(e, t, u);
    return [f.x, f.y, f.z].flatMap((axis) => [...axis, -dot(axis, f.eye) * f.size]).concat([0, 0, 0, 1]);
};
const referencePoint = (flat, p) => [0, 1, 2].map((i) => flat[i * 4] * p[0] + flat[i * 4 + 1] * p[1] + flat[i * 4 + 2] * p[2] + flat[i * 4 + 3]);
const referenceDirection = (flat, d) => [0, 1, 2].map((i) => flat[i * 4] * d[0] + flat[i * 4 + 1] * d[1] + flat[i * 4 + 2] * d[2]);

const v = (a) => ({ x: a[0], y: a[1], z: a[2] });
const look = (e, t, u) => [...Mat4.lookAt(v(e), v(t), v(u))];
const close = (actual, expected, tolerance = 1e-12, message = '') => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance * Math.max(1, Math.abs(expected[i])),
        `${message} [${i}]: ${value} vs ${expected[i]}`));
};
const rowsOf = (flat) => [0, 1, 2].map((i) => flat.slice(i * 4, i * 4 + 3));
const orthonormalError = (flat) => {
    const rows = rowsOf(flat);
    let worst = 0;
    rows.forEach((a, i) => rows.forEach((b, j) => { worst = Math.max(worst, Math.abs(dot(a, b) - (i === j ? 1 : 0))); }));
    const det = dot(rows[0], crossRef(rows[1], rows[2]));
    return Math.max(worst, Math.abs(det - 1));
};
const finiteLastRow = (flat) => {
    assert.ok(flat.every(Number.isFinite), 'every entry is finite');
    assert.deepEqual(flat.slice(12), [0, 0, 0, 1], 'last row is exactly [0 0 0 1]');
};
/** mulberry32: a fixed-seed generator so the random cases are reproducible. */
const rng = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- API surface ----

test('lookAt is one static three-argument factory returning a new independent Mat4', () => {
    assert.equal(typeof Mat4.lookAt, 'function');
    assert.equal(Mat4.lookAt.length, 3);
    for (const other of [Mat2, Mat3]) assert.equal(other.lookAt, undefined, 'only Mat4 has lookAt');
    assert.equal(new Mat4(...Mat4.identity).lookAt, undefined, 'no instance form');
    const eye = { x: 0, y: 0, z: 5 }, target = { x: 0, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 };
    const a = Mat4.lookAt(eye, target, up), b = Mat4.lookAt(eye, target, up);
    assert.ok(a instanceof Mat4);
    assert.notEqual(a, b);
    a.mul(Mat4.scalar(2));
    assert.deepEqual([...b], [...Mat4.lookAt(eye, target, up)], 'results do not share storage');
});

// ---- hand-computed examples and directions ----

test('hand-computed design examples', () => {
    assert.deepEqual(look([0, 0, 0], [0, 0, -1], [0, 1, 0]).map((x) => x + 0), [...Mat4.identity]);
    assert.deepEqual(look([0, 0, 5], [0, 0, 0], [0, 1, 0]).map((x) => x + 0), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -5, 0, 0, 0, 1]);
    assert.deepEqual(look([1, 2, 3], [2, 2, 3], [0, 1, 0]).map((x) => x + 0), [0, 0, 1, -3, 0, 1, 0, -2, -1, 0, 0, 1, 0, 0, 0, 1]);
    const m = Mat4.lookAt({ x: 1, y: 2, z: 3 }, { x: 2, y: 2, z: 3 }, { x: 0, y: 1, z: 0 });
    close(m.transformPoint({ x: 1, y: 2, z: 3 }).toArray(), [0, 0, 0]);
    close(m.transformPoint({ x: 2, y: 2, z: 3 }).toArray(), [0, 0, -1]);
});

test('axis-aligned and general directions, non-perpendicular up, up scaling', () => {
    const cases = [
        [[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 0, 0], [-1, 0, 0], [0, 1, 0]],
        [[0, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 0, 0], [0, -1, 0], [0, 0, -1]],
        [[3, -2, 1], [3, -2, -9], [1, 0, 0]], [[3, -2, 1], [3, -2, 9], [0.3, 1, 0]],
        [[1, 2, 3], [-4, 7, 0.5], [0.2, 1, -0.3]], [[-5, 0.25, 8], [2, 3, -1], [1, 1, 1]],
    ];
    for (const [e, t, u] of cases) {
        const actual = look(e, t, u);
        close(actual, referenceMatrix(e, t, u), 1e-12, JSON.stringify([e, t, u]));
        finiteLastRow(actual);
        assert.ok(orthonormalError(actual) <= 1e-12);
        close(look(e, t, scale(u, 1e-7)), actual, 1e-12, 'positive up scale 1e-7');
        close(look(e, t, scale(u, 4e9)), actual, 1e-12, 'positive up scale 4e9');
        // A negative up scale flips the screen's roll by 180°: x and y are negated, z and the translation along z are unchanged.
        const flipped = look(e, t, scale(u, -2));
        close(flipped, referenceMatrix(e, t, scale(u, -1)), 1e-12, 'negative up scale vs reference');
        for (const column of [0, 1, 2, 3]) {
            close([flipped[column], flipped[4 + column]], [-actual[column], -actual[4 + column]], 1e-12, 'x and y negate');
            assert.ok(Math.abs(flipped[8 + column] - actual[8 + column]) <= 1e-12 * Math.max(1, Math.abs(actual[8 + column])));
        }
    }
});

test('camera frame properties: eye to origin, target to -Z, view axes, point vs direction, pose inverse', () => {
    const rand = rng(77);
    for (let n = 0; n < 40; n++) {
        const e = [0, 0, 0].map(() => (rand() - 0.5) * 20), t = [0, 0, 0].map(() => (rand() - 0.5) * 20);
        const u = [0, 0, 0].map(() => rand() - 0.5);
        const m = Mat4.lookAt(v(e), v(t), v(u));
        const f = referenceFrame(e, t, u);
        const distance = Math.sqrt(dot(sub(t, e), sub(t, e)));
        close(m.transformPoint(v(e)).toArray(), [0, 0, 0], 1e-12, 'eye');
        close(m.transformPoint(v(t)).toArray(), [0, 0, -distance], 1e-12, 'target');
        close(m.transformDirection(v(f.x)).toArray(), [1, 0, 0], 1e-12, 'x axis');
        close(m.transformDirection(v(f.y)).toArray(), [0, 1, 0], 1e-12, 'y axis');
        close(m.transformDirection(v(f.z)).toArray(), [0, 0, 1], 1e-12, 'z axis (back)');
        const p = [rand() * 5, rand() * 5, rand() * 5], d = [rand(), rand(), rand()];
        close(m.transformPoint(v(p)).toArray(), [dot(f.x, sub(p, e)), dot(f.y, sub(p, e)), dot(f.z, sub(p, e))], 1e-12, 'point');
        close(m.transformDirection(v(d)).toArray(), [dot(f.x, d), dot(f.y, d), dot(f.z, d)], 1e-12, 'direction ignores translation');
        // Camera world pose [x y z e; 0 0 0 1] (axes as columns) composed with the view matrix is the identity both ways.
        const pose = new Mat4(f.x[0], f.y[0], f.z[0], e[0], f.x[1], f.y[1], f.z[1], e[1], f.x[2], f.y[2], f.z[2], e[2], 0, 0, 0, 1);
        close([...Mat4.mul(m, pose)], [...Mat4.identity], 1e-12, 'view · pose');
        close([...Mat4.mul(pose, m)], [...Mat4.identity], 1e-12, 'pose · view');
        close([...m.inversed], [...pose], 1e-9, 'inversed (auxiliary comparison)');
        // Points in front of the camera have view z < 0.
        const ahead = [e[0] + (t[0] - e[0]) * 0.5, e[1] + (t[1] - e[1]) * 0.5, e[2] + (t[2] - e[2]) * 0.5];
        assert.ok(m.transformPoint(v(ahead)).z < 0);
        assert.ok(orthonormalError([...m]) <= 1e-12);
    }
});

// ---- inputs: structural types, reads, immutability ----

test('structural inputs: Vec3, Vec4, integer vectors, frozen objects', () => {
    const expected = [...Mat4.lookAt({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: -2 }, { x: 0, y: 1, z: 0 })];
    assert.deepEqual([...Mat4.lookAt(new Vec3(1, 2, 3), new Vec3(4, 6, -2), new Vec3(0, 1, 0))], expected);
    assert.deepEqual([...Mat4.lookAt(new Vec4(1, 2, 3, 99), new Vec4(4, 6, -2, NaN), new Vec4(0, 1, 0, Infinity))], expected);
    assert.deepEqual([...Mat4.lookAt(new IntVec3(1, 2, 3), new IntVec3(4, 6, -2), new IntVec3(0, 1, 0))], expected);
    const frozen = (o) => Object.freeze({ ...o });
    assert.deepEqual([...Mat4.lookAt(frozen({ x: 1, y: 2, z: 3 }), frozen({ x: 4, y: 6, z: -2 }), frozen({ x: 0, y: 1, z: 0 }))], expected);
    assert.doesNotThrow(() => Mat4.lookAt(Object.freeze(new Vec3(1, 2, 3)), Object.freeze(new Vec3(4, 6, -2)), Object.freeze(new Vec3(0, 1, 0))));
});

/** An object whose x/y/z/w accessors count reads. */
const counting = (x, y, z) => {
    const reads = { x: 0, y: 0, z: 0, w: 0 };
    const object = {};
    for (const [name, value] of [['x', x], ['y', y], ['z', z]]) {
        Object.defineProperty(object, name, { get() { reads[name]++; return value; }, enumerable: true });
    }
    Object.defineProperty(object, 'w', { get() { reads.w++; return 7; }, enumerable: true });
    return { object, reads };
};

test('each required component is read once per role and w is never read', () => {
    const eye = counting(1, 2, 3), target = counting(4, 6, -2), up = counting(0, 1, 0);
    Mat4.lookAt(eye.object, target.object, up.object);
    for (const { reads } of [eye, target, up]) assert.deepEqual(reads, { x: 1, y: 1, z: 1, w: 0 });
    // One object in two roles is read once per role.
    const shared = counting(1, 2, 3), far = counting(5, -1, 9);
    Mat4.lookAt(shared.object, far.object, shared.object);
    assert.deepEqual(shared.reads, { x: 2, y: 2, z: 2, w: 0 });
    assert.deepEqual(far.reads, { x: 1, y: 1, z: 1, w: 0 });
});

test('inputs are not modified and every call returns a fresh matrix', () => {
    const e = { x: 1, y: 2, z: 3 }, t = { x: 4, y: 6, z: -2 }, u = { x: 0.2, y: 1, z: 0 };
    const before = JSON.stringify([e, t, u]);
    const first = Mat4.lookAt(e, t, u), second = Mat4.lookAt(e, t, u);
    assert.equal(JSON.stringify([e, t, u]), before);
    assert.notEqual(first, second);
    first.mul(Mat4.scalar(3));
    assert.deepEqual([...second], [...Mat4.lookAt(e, t, u)]);
});

// ---- rejection ----

test('degenerate and non-finite inputs throw RangeError and leave the inputs unchanged', () => {
    const good = { e: [1, 2, 3], t: [4, 6, -2], u: [0, 1, 0] };
    // Each rejection has its own message, so a deleted check cannot hide behind a later NaN-propagation failure.
    const bad = (e, t, u, label, message) => {
        const inputs = [v(e), v(t), v(u)], before = JSON.stringify(inputs);
        assert.throws(() => Mat4.lookAt(...inputs), { name: 'RangeError', message }, label);
        assert.equal(JSON.stringify(inputs), before, `${label}: inputs unchanged`);
    };
    bad([1, 2, 3], [1, 2, 3], [0, 1, 0], 'eye equals target', /differ/);
    bad([0, 0, 0], [-0, -0, -0], [0, 1, 0], 'eye equals target including signed zeros', /differ/);
    bad(good.e, good.t, [0, 0, 0], 'zero up', /nonzero up/);
    bad(good.e, good.t, [-0, 0, 0], 'signed zero up', /nonzero up/);
    for (const value of [NaN, Infinity, -Infinity]) {
        for (let k = 0; k < 3; k++) {
            for (const role of ['e', 't', 'u']) {
                const args = { ...good, [role]: good[role].map((x, i) => (i === k ? value : x)) };
                bad(args.e, args.t, args.u, `${role}[${k}] = ${value}`, /finite eye, target and up/);
            }
        }
    }
    // parallel and antiparallel up, from several scales and directions
    bad([0, 0, 0], [0, 0, -1], [0, 0, 1], 'up antiparallel to the view', /parallel/);
    bad([0, 0, 0], [0, 0, -1], [0, 0, -3], 'up parallel to the view', /parallel/);
    bad([0, 0, 0], [3, 4, 5], [3, 4, 5], 'up along the forward', /parallel/);
    bad([0, 0, 0], [3, 4, 5], [-6, -8, -10], 'up along the back', /parallel/);
    bad([1e9, 1e9, 1e9], [1e9 + 1, 1e9, 1e9], [-1e-9, 0, 0], 'tiny up parallel to a tiny view', /parallel/);
});

test('no silent fallback: a failing call never returns an identity or substituted-up matrix', () => {
    let result;
    try { result = Mat4.lookAt({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }); } catch (error) { result = error; }
    assert.ok(result instanceof RangeError);
    assert.ok(!(result instanceof Mat4));
});

// ---- policy A boundary |u0 × z| <= 1e-8 ----

test('policy A: the 1e-8 boundary for z = (1, 0, 0) and up = (1, delta, 0)', () => {
    const at = (delta, zSign = 1, size = 1) => Mat4.lookAt({ x: zSign * size, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: size, y: delta * size, z: 0 });
    for (const delta of [0, 0.5e-8, LIMIT]) {
        for (const sign of [1, -1]) assert.throws(() => at(delta, sign), { name: 'RangeError', message: /parallel/ }, `delta=${delta} sign=${sign}`);
    }
    for (const sign of [1, -1]) {
        const m = [...at(2e-8, sign)];
        finiteLastRow(m);
        assert.ok(orthonormalError(m) <= 1e-12, 'orthonormal at 2e-8');
        // up is (1, 2e-8, 0): the perpendicular part is +Y (for z = +X) and the roll is exact here.
        assert.deepEqual(m.slice(4, 7).map((x) => x + 0), [0, 1, 0]);
        close([...m], referenceMatrix([sign, 0, 0], [0, 0, 0], [1, 2e-8, 0]), 1e-6, 'roll near the boundary (coarse)');
    }
    // a different scale of the whole configuration does not move the boundary
    for (const size of [1e-100, 1e6, 1e150]) {
        assert.throws(() => at(LIMIT, 1, size), { name: 'RangeError', message: /parallel/ });
        assert.doesNotThrow(() => at(2e-8, 1, size));
    }
    // the next double above 1e-8 is accepted (the check is L <= 1e-8 on the computed length)
    assert.doesNotThrow(() => at(1.0000000000000002e-8));
});

test('near-degenerate random directions: separated enough are orthonormal and finite, closer ones are rejected', () => {
    const rand = rng(4242);
    for (let n = 0; n < 200; n++) {
        const e = [0, 0, 0].map(() => (rand() - 0.5) * 10), t = [0, 0, 0].map(() => (rand() - 0.5) * 10);
        const z = unit(sub(e, t));
        const trial = crossRef(z, [rand() + 0.1, rand() - 0.5, rand() - 0.5]);
        const perpendicular = unit(trial);
        for (const sine of [0.5e-8, 2e-8, 1e-6]) {
            const flip = n % 2 === 0 ? 1 : -1;
            const u = [0, 1, 2].map((i) => flip * z[i] + sine * perpendicular[i]);
            if (sine < LIMIT) {
                assert.throws(() => Mat4.lookAt(v(e), v(t), v(u)), { name: 'RangeError', message: /parallel/ }, `sine=${sine}`);
            } else {
                const m = [...Mat4.lookAt(v(e), v(t), v(u))];
                finiteLastRow(m);
                assert.ok(orthonormalError(m) <= 1e-12, `sine=${sine}: ${orthonormalError(m)}`);
            }
        }
    }
});

// ---- extreme magnitudes ----

test('Number.MIN_VALUE and mixed tiny/large sizes', () => {
    const near = (actual, expected, message) => {
        assert.equal(actual.length, expected.length, message);
        actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]) <= 1e-12 * Math.max(Math.abs(expected[i]), 1e-300), `${message} [${i}]: ${x} vs ${expected[i]}`));
    };
    let m = look([MIN, 0, 0], [0, 0, 0], [0, 1, 0]);
    finiteLastRow(m);
    near(m, referenceMatrix([MIN, 0, 0], [0, 0, 0], [0, 1, 0]), 'eye = MIN_VALUE');
    assert.deepEqual(m.slice(8, 12).map((x) => x + 0), [1, 0, 0, -MIN]);
    // eye and target differ by exactly MIN_VALUE; up = MIN_VALUE along +X, so right = up × back
    m = look([0, 0, 2 * MIN], [0, 0, MIN], [MIN, 0, 0]);
    finiteLastRow(m);
    assert.deepEqual(m.slice(0, 3).map((x) => x + 0), [0, -1, 0], 'x row');
    assert.deepEqual(m.slice(4, 7).map((x) => x + 0), [1, 0, 0], 'y row');
    assert.deepEqual(m.slice(8, 11).map((x) => x + 0), [0, 0, 1], 'z row');
    // tiny and huge up against ordinary and tiny views
    assert.deepEqual(look([0, 0, 5], [0, 0, 0], [0, MIN, 0]), look([0, 0, 5], [0, 0, 0], [0, 1, 0]));
    assert.deepEqual(look([0, 0, 5], [0, 0, 0], [0, MAX, 0]), look([0, 0, 5], [0, 0, 0], [0, 1, 0]));
    near(look([MIN, 0, 0], [0, 0, 0], [0, MAX, 0]), look([MIN, 0, 0], [0, 0, 0], [0, 1, 0]), 'huge up, tiny view');
    // mixed magnitudes inside one vector: the 1e-300 component of up is lost against 1e300, which is the correct direction (+X)
    near(look([0, 0, 5], [0, 0, 0], [1e300, 1e-300, 0]), referenceMatrix([0, 0, 5], [0, 0, 0], [1, 0, 0]), 'mixed up');
    // eye = (1e300, 1e-300, 0): the tiny y of the eye is lost in the view direction (+X), but the translation keeps -x·eye exactly
    m = look([1e300, 1e-300, 0], [0, 0, 0], [0, 0, 1]);
    finiteLastRow(m);
    assert.deepEqual(m.slice(0, 3).map((x) => x + 0), [0, 1, 0]);
    assert.deepEqual(m.slice(8, 11).map((x) => x + 0), [1, 0, 0]);
    assert.deepEqual([m[3], m[7] + 0, m[11]], [-1e-300, 0, -1e300]);
});

test('Number.MAX_VALUE, 1e+-300 and rescaled independent references', () => {
    const cases = [
        [[MAX, 0, 0], [0, 0, 0], [0, 1, 0]],
        [[0, 0, 0], [MAX, MAX, MAX], [0, 1, 0]],
        [[0, MAX, 0], [0, 0, 0], [MAX, 0, 0]],
        [[1e300, 1e300, 0], [0, 0, 0], [0, 1e-300, 1e300]],
        [[1e300, -4e299, 7e298], [-2e299, 1e300, 5e299], [1e300, 1e300, 1e300]],
        [[3e-300, 5e-300, 1e-300], [-1e-300, 2e-300, 4e-300], [1, 2, 3]],
        [[1e-300, 1e-300, 1e-300], [0, 0, 0], [1e300, 0, 1e-300]],
    ];
    for (const [e, t, u] of cases) {
        const actual = look(e, t, u), expected = referenceMatrix(e, t, u);
        finiteLastRow(actual);
        close(rowsOf(actual).flat(), rowsOf(expected).flat(), 1e-12, `rotation ${JSON.stringify([e, t, u])}`);
        [3, 7, 11].forEach((i) => assert.ok(Math.abs(actual[i] - expected[i]) <= 1e-12 * Math.max(Math.abs(expected[i]), MIN), `translation ${i}: ${actual[i]} vs ${expected[i]}`));
    }
});

test('a large common position with a small real difference keeps the difference', () => {
    const big = 2 ** 1000, ulp = 2 ** 948;
    const m = look([big, big, big], [big, big, big + ulp], [0, 1, 0]);      // eye - target = (0, 0, -ulp), so the back axis is -Z
    finiteLastRow(m);
    assert.deepEqual(m.slice(0, 3).map((x) => x + 0), [-1, 0, 0]);
    assert.deepEqual(m.slice(4, 7).map((x) => x + 0), [0, 1, 0]);
    assert.deepEqual(m.slice(8, 11).map((x) => x + 0), [0, 0, -1]);
    assert.deepEqual([m[3], m[7], m[11]], [big, -big, big]);
});

test('direct subtraction overflow falls back to halved operands', () => {
    const m = look([MAX, 0, 0], [-MAX, 0, 0], [0, 1, 0]);
    finiteLastRow(m);
    assert.deepEqual(m.slice(8, 12).map((x) => x + 0), [1, 0, 0, -MAX]);
    assert.deepEqual(m.slice(4, 8).map((x) => x + 0), [0, 1, 0, 0]);
    // only the y difference overflows; the result must still equal the unit direction (1, 2^1025 ~ MAX, 0) normalized
    const d = look([1, MAX, 0], [0, -MAX, 0], [0, 0, 1]);
    finiteLastRow(d);
    const expected = referenceMatrix([1, MAX, 0], [0, -MAX, 0], [0, 0, 1]);
    close(rowsOf(d).flat(), rowsOf(expected).flat(), 1e-12);
    assert.ok(orthonormalError(d) <= 1e-12);
});

test('dot-product overflow falls back to scaling by the largest eye component', () => {
    // eye = 0.85 MAX in every component and back axis (.64, .64, -sqrt(1 - 2 * .64^2)): the direct z·eye overflows in the middle and cancels.
    const k = 0.85 * MAX, c = 0.64, s = -Math.sqrt(1 - 2 * c * c);
    const zDirection = [c, c, s];
    const e = [k, k, k];
    const t = [0, 1, 2].map((i) => e[i] - zDirection[i] * 1e300);
    // choose up so that the camera x and y axes each see the eye's projection onto the image plane at about 45 degrees
    const f0 = unit(zDirection);
    const inPlane = unit(sub([1, 1, 1], scale(f0, dot([1, 1, 1], f0))));
    const other = unit(crossRef(f0, inPlane));
    const up = unit([0, 1, 2].map((i) => inPlane[i] + other[i]));
    const actual = look(e, t, up);
    finiteLastRow(actual);
    const frame = referenceFrame(e, t, up);
    assert.ok(Math.abs(dot(frame.x, frame.eye)) > 0.1 && Math.abs(dot(frame.y, frame.eye)) > 0.1, 'x and y both see a substantial eye component');
    [frame.x, frame.y, frame.z].forEach((axis, i) => {
        const direct = axis[0] * e[0] + axis[1] * e[1] + axis[2] * e[2];
        if (i === 2) assert.ok(!Number.isFinite(direct), 'the direct z dot overflows, so the fallback path runs');
        const expected = -dot(axis, frame.eye) * frame.size;
        assert.ok(Math.abs(actual[i * 4 + 3] - expected) <= 1e-10 * Math.abs(frame.size), `translation ${i}: ${actual[i * 4 + 3]} vs ${expected}`);
    });
});

test('an unrepresentable translation is rejected', () => {
    const translation = { name: 'RangeError', message: /translation/ };
    assert.throws(() => Mat4.lookAt({ x: MAX, y: MAX, z: MAX }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), translation);
    assert.throws(() => Mat4.lookAt({ x: MAX, y: MAX, z: MAX }, { x: -MAX, y: -MAX, z: -MAX }, { x: 0, y: 1, z: 0 }), translation);
    assert.throws(() => Mat4.lookAt({ x: -MAX, y: MAX, z: 0 }, { x: MAX, y: -MAX, z: 0 }, { x: 0, y: 0, z: 1 }), translation);
});

// ---- seeded comparison with the independent Gram–Schmidt reference ----

test('seeded general inputs match the independent Gram–Schmidt reference', () => {
    const rand = rng(20261219);
    let compared = 0, worstMatrix = 0, worstOrthogonality = 0, worstPoint = 0;
    for (let n = 0; n < 600; n++) {
        const magnitude = 10 ** (Math.floor(rand() * 7) - 3);
        const e = [0, 0, 0].map(() => (rand() - 0.5) * 2 * magnitude);
        const t = [0, 0, 0].map(() => (rand() - 0.5) * 2 * magnitude);
        const u = [0, 0, 0].map(() => (rand() - 0.5) * 2 * 10 ** (Math.floor(rand() * 9) - 4));
        const z = unit(sub(e, t)), uu = unit(u);
        if (Math.sqrt(dot(crossRef(uu, z), crossRef(uu, z))) < 1e-3) continue;      // stably separated directions only
        const actual = look(e, t, u), expected = referenceMatrix(e, t, u);
        finiteLastRow(actual);
        close(actual, expected, 1e-12, `case ${n}`);
        worstMatrix = Math.max(worstMatrix, ...actual.map((x, i) => Math.abs(x - expected[i]) / Math.max(1, Math.abs(expected[i]))));
        worstOrthogonality = Math.max(worstOrthogonality, orthonormalError(actual));
        const p = [0, 0, 0].map(() => (rand() - 0.5) * 2 * magnitude), d = [rand() - 0.5, rand() - 0.5, rand() - 0.5];
        const m = Mat4.lookAt(v(e), v(t), v(u));
        const pointRef = referencePoint(expected, p);
        const tolerance = 1e-12 * Math.max(1, ...p.map(Math.abs), ...e.map(Math.abs));
        m.transformPoint(v(p)).toArray().forEach((x, i) => { worstPoint = Math.max(worstPoint, Math.abs(x - pointRef[i]) / Math.max(1, magnitude)); assert.ok(Math.abs(x - pointRef[i]) <= tolerance, `point ${n}`); });
        close(m.transformDirection(v(d)).toArray(), referenceDirection(expected, d), 1e-12, `direction ${n}`);
        compared++;
    }
    assert.ok(compared >= 500, `compared ${compared} cases`);
    assert.ok(worstOrthogonality <= 1e-12, `orthogonality/determinant error ${worstOrthogonality}`);
    assert.ok(worstMatrix <= 1e-12 && worstPoint <= 1e-12);
});

test('the lookAt module leaves existing classes and tables unchanged', () => {
    assert.deepEqual([...Mat4.fromTranslation({ x: 1, y: 2, z: 3 })], [1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 3, 0, 0, 0, 1]);
    assert.deepEqual(Object.getOwnPropertyNames(Mat4).filter((name) => /look|view|camera/i.test(name)), ['lookAt']);
    assert.deepEqual(Object.getOwnPropertyNames(Mat4.prototype).filter((name) => /look|view|camera/i.test(name)), []);
});
