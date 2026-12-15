# RECOVERY-04B measurement archive

Raw ns/op samples of the RECOVERY-04B experiments, kept so that every figure in
[docs/design/RECOVERY-04B.md](../../../docs/design/RECOVERY-04B.md) can be recomputed:

```sh
node benchmarks/report.mjs benchmarks/results/recovery-04b/baseline-vs-final.json
```

Each file holds, per case and per build, five processes of nine samples
(`nsPerOp`), their round, whether that build was measured first in the round,
the result digest and the finiteness check, plus commit and hash identifiers,
the Node.js, TypeScript and hardware description, and the run options. Medians,
quartiles, ratios, permutation p-values and Holm-adjusted p-values are not
stored; `report.mjs` derives them.

| File | Comparison (baseline → candidate) | Origin |
| --- | --- | --- |
| `baseline-vs-final.json` | `f68d057` → `fa1bbf1` (A+B), 51 cases, 5 rounds | measured in the original session |
| `a-a-control.json` | `f68d057` build → the same build | measured in the original session |
| `candidate-b-isolated.json` | `9ca9ed4` build (A only) → `fa1bbf1` (A+B) | measured in the original session |
| `candidate-c-isolated.json` | `fa1bbf1` (A+B) → uncommitted A+B+C experiment | measured in the original session |
| `candidate-c-dist.patch` | difference of the built JavaScript between `fa1bbf1` and the C experiment | extracted from the experimental build |
| `supplementary-mat3-new-9rounds.json` | `f68d057` build → `fa1bbf1` build, `Mat3.new` only, 9 rounds | **re-measured afterwards**; not mixed into any file above |
| `typedarray-size.mjs` | script behind the `Float64Array` length versus cost figures | script only; see below |

## Provenance and conversion

The first four JSON files were written by `benchmarks/run.mjs --out` at commit
`12dc0a1e6ec6e2212c3585b2206c38f578350d58` in an earlier layout and then
converted mechanically to this layout without changing any sample. The earlier
layout stored precomputed rows, temporary directory paths and the case index,
which were dropped. It did not record which build ran first; `measuredFirst` is
derived from the documented rule (baseline first when round + case index is
even) and `orderRecorded` is `false` in these four files. Files written by the
current `run.mjs` record the order and set `orderRecorded` to `true`.

After conversion every ratio, p-value, per-round ratio range, median, verdict
and digest recomputed from the samples equals the figures printed by the
original runs (largest absolute deviation 0 for all four files, 51 cases each),
so the figures in the design document did not change.

The candidate builds that were measured as external dist directories carry no
source hash; their JavaScript hashes are recorded. The A-only build has the same
JavaScript hash as a TypeScript 5.8.3 build of commit `9ca9ed4`
(`01cda04c9c2e…`) and the A+B build the same as `fa1bbf1` (`33036bd1530f…`),
which was checked by building both commits again. The C experiment was never
committed; its JavaScript differs from A+B only in `int-vec2.js`,
`int-vec3.js` and `int-vec4.js`, preserved in `candidate-c-dist.patch`.

## Data that was not preserved

- **Candidate A in isolation.** A partial run of the `Mat3` cases (base commit
  against the A-only build, 5 rounds) was only printed to the terminal. No JSON
  was kept and it is not reconstructed. Candidate A's effect is documented from
  `baseline-vs-final.json`, where `Mat3.invert` ran at 0.109× in all five rounds,
  and from the deterministic call counts (9 → 1 `adjugate` reads).
- A 3-round smoke run of two `Mat3` cases made while building the tool; terminal
  only, not used for any conclusion.
- The `Float64Array` size experiment (`typedarray-size.mjs`) was run once and
  its per-length medians were read from the terminal: 27–34 ns up to 64 bytes,
  about 900 ns at 72 bytes, about 2,100 ns at 128 bytes. Raw samples were not
  saved and the script was not re-run for the archive.
- The first execution of the supplementary `Mat3.new` re-measurement printed a
  ratio of 0.960 (p = 0.252, 9 rounds). It was repeated only to add revision
  labels to the JSON, and the repeat overwrote it. The archived repeat shows
  0.997 (p = 0.972). Neither run detected a difference, and the two ratios show
  the run-to-run spread of this single case.

## Environment of every archived run

Node.js v22.23.5, TypeScript 5.8.3 from the repository's `node_modules`,
Linux x64, Intel Xeon 2.10 GHz with 4 vCPUs, 16 GiB, one container, runs
executed sequentially. Nothing was measured on Node.js 24, on other hardware or
on the Minecraft Bedrock script engine.
