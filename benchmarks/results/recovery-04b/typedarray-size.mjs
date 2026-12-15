import { performance } from 'node:perf_hooks';
let sink = 0;
function time(length) {
    const make = new Function('n', `let a=0; for (let i=0;i<n;i++){ const t=new Float64Array(${length}); t[0]=i; a+=t[0]; } return a;`);
    for (let k = 0; k < 5; k++) make(20000);
    const samples = [];
    for (let k = 0; k < 9; k++) {
        globalThis.gc?.();
        const start = performance.now();
        sink += make(200000);
        samples.push(((performance.now() - start) * 1e6) / 200000);
    }
    samples.sort((a, b) => a - b);
    return samples[4];
}
for (const length of [2, 4, 7, 8, 9, 10, 16]) console.log(`Float64Array(${length}) ${length * 8} bytes: ${time(length).toFixed(1)} ns/alloc`);
