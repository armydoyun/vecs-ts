// Benchmark case definitions shared by the worker and the smoke test.
//
// Every case works on a pool of BLOCK independent inputs. One timed "block"
// applies the operation exactly once to every pool element, so a mutating
// operation never sees its own output. The untimed `restore` step puts every
// element back to its initial value before the next block. Inputs come from a
// seeded generator that depends only on the case name, so the baseline and the
// candidate receive identical values.

export const BLOCK = 1024;

export function mulberry32(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function seedFor(name) {
    let hash = 0x811c9dc5;
    for (let index = 0; index < name.length; index++) {
        hash = Math.imul(hash ^ name.charCodeAt(index), 0x01000193);
    }
    return hash >>> 0;
}

// Order-sensitive 32-bit FNV-1a digest over the exact bit patterns of numbers.
const bitView = new Float64Array(1);
const wordView = new Uint32Array(bitView.buffer);
export function mix(hash, value) {
    bitView[0] = value;
    hash = Math.imul(hash ^ wordView[0], 0x01000193);
    return Math.imul(hash ^ wordView[1], 0x01000193);
}
const foldVec2 = (hash, r) => mix(mix(hash, r.x), r.y);
const foldVec3 = (hash, r) => mix(foldVec2(hash, r), r.z);
const foldVec4 = (hash, r) => mix(foldVec3(hash, r), r.w);
const foldMat = (hash, r) => {
    for (const element of r) {
        hash = mix(hash, element);
    }
    return hash;
};
const foldNumber = mix;

const consumeVec2 = r => r.x + r.y;
const consumeVec3 = r => r.x + r.y + r.z;
const consumeVec4 = r => r.x + r.y + r.z + r.w;
const consumeMat = r => r.trace + r.get(0, 1);
const consumeNumber = r => r;

const range = n => Array.from({ length: n }, (_, index) => index);

export function createCases() {
    const cases = [];
    // group "op": no allocation by the operation itself or a scalar result;
    // group "alloc": every call returns a new object; group "workload": a
    // sequence of calls that builds, combines and consumes objects.
    function add(name, group, setup) {
        cases.push({ name, group, setup });
    }
    function simple(name, group, config) {
        add(name, group, (L, rng) => {
            const state = config.prepare(L, rng);
            const { fold, consume } = config;
            const op = config.op(state, L);
            const restore = config.restore ? config.restore(state) : () => {};
            return {
                restore,
                run() {
                    let acc = 0;
                    for (let i = 0; i < BLOCK; i++) {
                        acc += consume(op(i));
                    }
                    return acc;
                },
                // Runs one block on the current pool state; callers restore first.
                digest() {
                    let hash = 0x811c9dc5;
                    for (let i = 0; i < BLOCK; i++) {
                        hash = fold(hash, op(i));
                    }
                    return hash >>> 0;
                },
            };
        });
    }

    const uniform = (rng, lo, hi) => lo + (hi - lo) * rng();
    const reals = (rng, n, dim, lo = -16, hi = 16) =>
        range(n).map(() => range(dim).map(() => uniform(rng, lo, hi)));
    const unitAxes = (rng, n) => reals(rng, n, 3, -1, 1).map(([x, y, z]) => {
        const length = Math.hypot(x, y, z) || 1;
        return [x / length, y / length, z / length];
    });
    const toLike = a => ({ x: a[0], y: a[1], z: a[2] });

    // ---- creation ---------------------------------------------------------
    for (const [dim, key] of [[2, 'Vec2'], [3, 'Vec3'], [4, 'Vec4']]) {
        const fold = [null, null, foldVec2, foldVec3, foldVec4][dim];
        const consume = [null, null, consumeVec2, consumeVec3, consumeVec4][dim];
        simple(`${key}.new`, 'alloc', {
            prepare: (L, rng) => ({ L, data: reals(rng, BLOCK, dim) }),
            op: ({ L, data }) => ({ 2: i => new L.Vec2(data[i][0], data[i][1]),
                3: i => new L.Vec3(data[i][0], data[i][1], data[i][2]),
                4: i => new L.Vec4(data[i][0], data[i][1], data[i][2], data[i][3]) })[dim],
            fold, consume,
        });
    }
    for (const [dim, key] of [[2, 'IntVec2'], [3, 'IntVec3'], [4, 'IntVec4']]) {
        const fold = [null, null, foldVec2, foldVec3, foldVec4][dim];
        const consume = [null, null, consumeVec2, consumeVec3, consumeVec4][dim];
        const prepare = (L, rng) => ({ L, data: reals(rng, BLOCK, dim, -50, 50) });
        simple(`${key}.new`, 'alloc', {
            prepare,
            op: ({ L, data }) => ({ 2: i => new L.IntVec2(data[i][0], data[i][1]),
                3: i => new L.IntVec3(data[i][0], data[i][1], data[i][2]),
                4: i => new L.IntVec4(data[i][0], data[i][1], data[i][2], data[i][3]) })[dim],
            fold, consume,
        });
        simple(`${key}.from`, 'alloc', {
            prepare: (L, rng) => {
                const state = prepare(L, rng);
                state.likes = state.data.map(d => ({ x: d[0], y: d[1], z: d[2], w: d[3] }));
                return state;
            },
            op: ({ L, likes }) => i => L[key].from(likes[i]),
            fold, consume,
        });
        simple(`${key}.fromArray`, 'alloc', {
            prepare,
            op: ({ L, data }) => i => L[key].fromArray(data[i]),
            fold, consume,
        });
        simple(`${key}.fromScalar`, 'alloc', {
            prepare: (L, rng) => ({ L, data: reals(rng, BLOCK, 1, -50, 50) }),
            op: ({ L, data }) => i => L[key].fromScalar(data[i][0]),
            fold, consume,
        });
    }
    simple('Quat.new', 'alloc', {
        prepare: (L, rng) => ({ L, data: reals(rng, BLOCK, 4) }),
        op: ({ L, data }) => i => new L.Quat(data[i][0], data[i][1], data[i][2], data[i][3]),
        fold: foldVec4, consume: consumeVec4,
    });
    simple('Mat2.new', 'alloc', {
        prepare: (L, rng) => ({ L, data: reals(rng, BLOCK, 4) }),
        op: ({ L, data }) => i => new L.Mat2(data[i][0], data[i][1], data[i][2], data[i][3]),
        fold: foldMat, consume: consumeMat,
    });
    simple('Mat3.new', 'alloc', {
        prepare: (L, rng) => ({ L, data: reals(rng, BLOCK, 9) }),
        op: ({ L, data }) => i => new L.Mat3(data[i][0], data[i][1], data[i][2],
            data[i][3], data[i][4], data[i][5], data[i][6], data[i][7], data[i][8]),
        fold: foldMat, consume: consumeMat,
    });

    // ---- representative vector operations ---------------------------------
    const vec3Pair = (L, rng) => {
        const a = reals(rng, BLOCK, 3);
        const b = reals(rng, BLOCK, 3);
        return {
            L, a, b,
            av: a.map(d => new L.Vec3(d[0], d[1], d[2])),
            bv: b.map(d => new L.Vec3(d[0], d[1], d[2])),
        };
    };
    const restoreVec3 = ({ av, a }) => () => {
        for (let i = 0; i < BLOCK; i++) {
            av[i].x = a[i][0];
            av[i].y = a[i][1];
            av[i].z = a[i][2];
        }
    };
    simple('Vec3.add (instance)', 'op', {
        prepare: vec3Pair, restore: restoreVec3,
        op: ({ av, bv }) => i => av[i].add(bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.add (static)', 'alloc', {
        prepare: vec3Pair,
        op: ({ L, av, bv }) => i => L.Vec3.add(av[i], bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.dot (instance)', 'op', {
        prepare: vec3Pair,
        op: ({ av, bv }) => i => av[i].dot(bv[i]),
        fold: foldNumber, consume: consumeNumber,
    });
    simple('Vec3.cross (static)', 'alloc', {
        prepare: vec3Pair,
        op: ({ L, av, bv }) => i => L.Vec3.cross(av[i], bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.normalize (instance)', 'op', {
        prepare: vec3Pair, restore: restoreVec3,
        op: ({ av }) => i => av[i].normalize(),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.slerp (static)', 'alloc', {
        prepare: vec3Pair,
        op: ({ L, av, bv }) => i => L.Vec3.slerp(av[i], bv[i], 0.35),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.slerp (instance)', 'op', {
        prepare: vec3Pair, restore: restoreVec3,
        op: ({ av, bv }) => i => av[i].slerp(bv[i], 0.35),
        fold: foldVec3, consume: consumeVec3,
    });

    const intPair = (L, rng) => {
        const a = reals(rng, BLOCK, 3, -1000, 1000).map(d => d.map(Math.floor));
        const b = reals(rng, BLOCK, 3, -1000, 1000).map(d => d.map(Math.floor));
        return {
            L, a, b,
            av: a.map(d => new L.IntVec3(d[0], d[1], d[2])),
            bv: b.map(d => new L.IntVec3(d[0], d[1], d[2])),
        };
    };
    const restoreIntVec3 = ({ av, a }) => () => {
        for (let i = 0; i < BLOCK; i++) {
            av[i].x = a[i][0];
            av[i].y = a[i][1];
            av[i].z = a[i][2];
        }
    };
    simple('IntVec3.add (static)', 'alloc', {
        prepare: intPair,
        op: ({ L, av, bv }) => i => L.IntVec3.add(av[i], bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.mul (static)', 'alloc', {
        prepare: intPair,
        op: ({ L, av, bv }) => i => L.IntVec3.mul(av[i], bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.add (instance)', 'op', {
        prepare: intPair, restore: restoreIntVec3,
        op: ({ av, bv }) => i => av[i].add(bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.mul (instance)', 'op', {
        prepare: intPair, restore: restoreIntVec3,
        op: ({ av, bv }) => i => av[i].mul(bv[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.x (setter)', 'op', {
        prepare: (L, rng) => {
            const state = intPair(L, rng);
            state.fractions = reals(rng, BLOCK, 1, -50, 50).map(d => d[0]);
            return state;
        },
        restore: restoreIntVec3,
        op: ({ av, fractions }) => i => {
            av[i].x = fractions[i];
            return av[i];
        },
        fold: foldVec3, consume: consumeVec3,
    });

    // ---- rotation -----------------------------------------------------------
    const PRIORITIES = [0, 1, 2, 3, 4, 5];
    const rotationInputs = (L, rng) => {
        const base = vec3Pair(L, rng);
        base.axes = unitAxes(rng, BLOCK).map(toLike);
        base.angles = reals(rng, BLOCK, 1, -Math.PI, Math.PI).map(d => d[0]);
        base.eulers = reals(rng, BLOCK, 3, -Math.PI, Math.PI);
        base.eulerVecs = base.eulers.map(d => new L.Vec3(d[0], d[1], d[2]));
        base.priorities = range(BLOCK).map(i => PRIORITIES[i % 6]);
        base.quats = range(BLOCK).map(i => {
            const q = L.Quat.fromAxisAngle(base.axes[i], base.angles[i]);
            return q;
        });
        base.intData = reals(rng, BLOCK, 3, -1000, 1000).map(d => d.map(Math.floor));
        base.intVecs = base.intData.map(d => new L.IntVec3(d[0], d[1], d[2]));
        return base;
    };
    const restoreRotation = ({ av, a }) => restoreVec3({ av, a });
    simple('Vec3.rotationFromQuaternion', 'op', {
        prepare: rotationInputs, restore: restoreRotation,
        op: ({ av, axes, angles }) => i => av[i].rotationFromQuaternion(axes[i], angles[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Vec3.rotationFromEuler', 'op', {
        prepare: rotationInputs, restore: restoreRotation,
        op: ({ av, eulerVecs, priorities }) => i => av[i].rotationFromEuler(eulerVecs[i], priorities[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.rotationFromQuaternion', 'op', {
        prepare: rotationInputs,
        restore: ({ intVecs, intData }) => () => {
            for (let i = 0; i < BLOCK; i++) {
                intVecs[i].x = intData[i][0];
                intVecs[i].y = intData[i][1];
                intVecs[i].z = intData[i][2];
            }
        },
        op: ({ intVecs, axes, angles }) => i => intVecs[i].rotationFromQuaternion(axes[i], angles[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('IntVec3.rotationFromEuler', 'op', {
        prepare: rotationInputs,
        restore: ({ intVecs, intData }) => () => {
            for (let i = 0; i < BLOCK; i++) {
                intVecs[i].x = intData[i][0];
                intVecs[i].y = intData[i][1];
                intVecs[i].z = intData[i][2];
            }
        },
        op: ({ intVecs, eulerVecs, priorities }) => i => intVecs[i].rotationFromEuler(eulerVecs[i], priorities[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Quat.fromEuler', 'alloc', {
        prepare: rotationInputs,
        op: ({ L, eulers, priorities }) => i => L.Quat.fromEuler(eulers[i][0], eulers[i][1], eulers[i][2], priorities[i]),
        fold: foldVec4, consume: consumeVec4,
    });
    simple('Quat.rotateVec3', 'op', {
        prepare: rotationInputs, restore: restoreRotation,
        op: ({ av, quats }) => i => quats[i].rotateVec3(av[i]),
        fold: foldVec3, consume: consumeVec3,
    });
    simple('Quat.rotationTo', 'alloc', {
        prepare: rotationInputs,
        op: ({ L, av, bv }) => i => L.Quat.rotationTo(av[i], bv[i]),
        fold: foldVec4, consume: consumeVec4,
    });

    // ---- matrices -------------------------------------------------------------
    // Rows are strictly diagonally dominant so that every inverse is well
    // conditioned and no input is singular.
    const dominant = (rng, n) => range(BLOCK).map(() => {
        const m = reals(rng, 1, n * n, -4, 4)[0];
        for (let row = 0; row < n; row++) {
            let sum = 0;
            for (let col = 0; col < n; col++) {
                if (col !== row) sum += Math.abs(m[row * n + col]);
            }
            m[row * n + row] = (row % 2 === 0 ? 1 : -1) * (sum + 2 + 2 * rng());
        }
        return m;
    });
    const matPair = (n, key) => (L, rng) => {
        const a = dominant(rng, n);
        const b = dominant(rng, n);
        const make = d => new L[key](...d);
        return { L, a, b, am: a.map(make), bm: b.map(make), n };
    };
    const restoreMat = ({ am, a, n }) => () => {
        for (let i = 0; i < BLOCK; i++) {
            for (let row = 0; row < n; row++) {
                for (let col = 0; col < n; col++) {
                    am[i].set(row, col, a[i][row * n + col]);
                }
            }
        }
    };
    for (const [n, key] of [[2, 'Mat2'], [3, 'Mat3']]) {
        const prepare = matPair(n, key);
        simple(`${key}.mul (static)`, 'alloc', {
            prepare,
            op: ({ L, am, bm }) => i => L[key].mul(am[i], bm[i]),
            fold: foldMat, consume: consumeMat,
        });
        simple(`${key}.mul (instance)`, 'op', {
            prepare, restore: restoreMat,
            op: ({ am, bm }) => i => am[i].mul(bm[i]),
            fold: foldMat, consume: consumeMat,
        });
        simple(`${key}.invert`, 'op', {
            prepare, restore: restoreMat,
            op: ({ am }) => i => am[i].invert(),
            fold: foldMat, consume: consumeMat,
        });
        simple(`${key}.inversed`, 'alloc', {
            prepare,
            op: ({ am }) => i => am[i].inversed,
            fold: foldMat, consume: consumeMat,
        });
    }
    simple('Mat3.adjugate', 'alloc', {
        prepare: matPair(3, 'Mat3'),
        op: ({ am }) => i => am[i].adjugate,
        fold: foldMat, consume: consumeMat,
    });
    simple('Mat3.clone + invert', 'workload', {
        prepare: matPair(3, 'Mat3'),
        op: ({ am }) => i => am[i].clone.invert(),
        fold: foldMat, consume: consumeMat,
    });

    // ---- whole workloads (object creation included) ---------------------------
    simple('workload: Vec3 pipeline', 'workload', {
        prepare: (L, rng) => ({ L, a: reals(rng, BLOCK, 3), b: reals(rng, BLOCK, 3) }),
        op: ({ L, a, b }) => i => {
            const u = L.Vec3.fromArray(a[i]);
            const v = new L.Vec3(b[i][0], b[i][1], b[i][2]);
            const w = L.Vec3.cross(u, v).normalize();
            return w.add(L.Vec3.add(u, v)).mulScalar(u.dot(v));
        },
        fold: foldVec3, consume: consumeVec3,
    });
    simple('workload: IntVec3 grid', 'workload', {
        prepare: (L, rng) => ({ L, a: reals(rng, BLOCK, 3, -50, 50), b: reals(rng, BLOCK, 3, -50, 50) }),
        op: ({ L, a, b }) => i => {
            const u = L.IntVec3.fromArray(a[i]);
            const v = L.IntVec3.from({ x: b[i][0], y: b[i][1], z: b[i][2] });
            return L.IntVec3.add(u, v).add(L.IntVec3.fromScalar(b[i][0]));
        },
        fold: foldVec3, consume: consumeVec3,
    });
    simple('workload: rotate by Euler + rotationTo', 'workload', {
        prepare: rotationInputs,
        op: ({ L, a, b, eulers, priorities }) => i => {
            const q = L.Quat.fromEuler(eulers[i][0], eulers[i][1], eulers[i][2], priorities[i]);
            const v = new L.Vec3(a[i][0], a[i][1], a[i][2]);
            q.rotateVec3(v);
            return L.Quat.rotationTo(v, new L.Vec3(b[i][0], b[i][1], b[i][2]));
        },
        fold: foldVec4, consume: consumeVec4,
    });
    simple('workload: Mat3 transform chain', 'workload', {
        prepare: matPair(3, 'Mat3'),
        op: ({ L, am, bm }) => i => L.Mat3.mul(am[i].inversed, bm[i]).invert(),
        fold: foldMat, consume: consumeMat,
    });

    return cases;
}
