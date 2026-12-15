// Statistics and table rendering shared by run.mjs and report.mjs.
//
// An archive ("vecs-ts-bench/1") keeps every raw ns/op sample:
//   cases[].builds.{baseline,candidate}[] = { round, digest, finiteSink, nsPerOp: [...] }
// summarize() recomputes every figure from those samples.

export const SCHEMA = 'vecs-ts-bench/1';

export const median = values => quantile(values, 0.5);

// Linear interpolation between order statistics (R type 7).
export function quantile(values, q) {
    const sorted = [...values].sort((a, b) => a - b);
    const position = (sorted.length - 1) * q;
    const low = Math.floor(position);
    const high = Math.ceil(position);
    return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
}

// Two-sided exact permutation test on process medians (difference of means).
// It enumerates every split, so keep each side to at most 9 processes.
export function permutationP(a, b) {
    const all = [...a, ...b];
    const total = all.reduce((sum, value) => sum + value, 0);
    const sumA = a.reduce((s, v) => s + v, 0);
    const observed = Math.abs(sumA / a.length - (total - sumA) / b.length);
    let extreme = 0;
    let count = 0;
    const pick = (start, chosen, sum) => {
        if (chosen === a.length) {
            const diff = Math.abs(sum / a.length - (total - sum) / b.length);
            count++;
            if (diff >= observed - 1e-12 * Math.abs(observed)) extreme++;
            return;
        }
        for (let index = start; index <= all.length - (a.length - chosen); index++) {
            pick(index + 1, chosen + 1, sum + all[index]);
        }
    };
    pick(0, 0, 0);
    return extreme / count;
}

// Holm step-down adjustment. It controls the family-wise error rate over all
// cases of one comparison; the smallest unadjusted p is multiplied by the
// number of cases.
export function holmAdjust(ps) {
    const order = ps.map((p, index) => ({ p, index })).sort((x, y) => x.p - y.p);
    const adjusted = new Array(ps.length);
    let running = 0;
    order.forEach(({ p, index }, rank) => {
        running = Math.max(running, Math.min(1, (ps.length - rank) * p));
        adjusted[index] = running;
    });
    return adjusted;
}

export const NO_DIFFERENCE = 'no difference detected';

// A verdict is a screening label, not a proof: "faster"/"SLOWER" need an
// unadjusted p <= 0.05 and a median shift of at least 3%; anything else only
// means that this experiment did not detect a difference.
export function classify(ratio, p) {
    return p <= 0.05 && Math.abs(ratio - 1) >= 0.03 ? (ratio < 1 ? 'faster' : 'SLOWER') : NO_DIFFERENCE;
}

export function summarize(archive) {
    const rows = archive.cases.map(entry => {
        const [base, cand] = [entry.builds.baseline, entry.builds.candidate];
        const digests = new Set([...base, ...cand].map(item => item.digest));
        const side = runs => {
            const samples = runs.flatMap(item => item.nsPerOp);
            const mid = median(samples);
            return {
                median: mid, q1: quantile(samples, 0.25), q3: quantile(samples, 0.75),
                opsPerSecond: 1e9 / mid, samples: samples.length,
                processMedians: runs.map(item => median(item.nsPerOp)),
            };
        };
        const b = side(base);
        const c = side(cand);
        const paired = b.processMedians.map((value, index) => c.processMedians[index] / value);
        const ratio = c.median / b.median;
        const p = permutationP(b.processMedians, c.processMedians);
        return {
            name: entry.name, group: entry.group, baseline: b, candidate: c, ratio, p,
            ratioMin: Math.min(...paired), ratioMax: Math.max(...paired), pairedRatios: paired,
            roundsFaster: paired.filter(value => value < 1).length,
            digest: digests.size === 1 ? [...digests][0] : [...digests].join('/'), sameDigest: digests.size === 1,
            finite: [...base, ...cand].every(item => item.finiteSink),
            verdict: classify(ratio, p),
        };
    });
    const adjusted = holmAdjust(rows.map(row => row.p));
    rows.forEach((row, index) => { row.pHolm = adjusted[index]; });
    return rows;
}

const fmt = (value, digits = 2) => value.toFixed(digits);
const ns = value => (value >= 100 ? fmt(value, 0) : fmt(value, 1));

export function renderTable(rows, { extended = false } = {}) {
    const header = extended
        ? ['case', 'group', 'base ns/op [Q1–Q3]', 'cand ns/op [Q1–Q3]', 'cand Mops/s', 'cand/base', 'round ratios', '<1', 'p', 'p Holm', 'verdict', 'digest']
        : ['case', 'group', 'base ns/op', 'cand ns/op', 'cand/base', 'round ratios', '<1', 'p', 'verdict', 'digest'];
    const quartiles = side => `${ns(side.median)} [${ns(side.q1)}–${ns(side.q3)}]`;
    const table = rows.map(row => {
        const common = [`${fmt(row.ratioMin, 3)}–${fmt(row.ratioMax, 3)}`, `${row.roundsFaster}/${row.pairedRatios.length}`];
        const digest = row.sameDigest ? `${row.digest} ok` : `MISMATCH ${row.digest}`;
        return extended
            ? [row.name, row.group, quartiles(row.baseline), quartiles(row.candidate), fmt(row.candidate.opsPerSecond / 1e6, 2),
                fmt(row.ratio, 3), ...common, fmt(row.p, 3), fmt(row.pHolm, 2), row.verdict, digest]
            : [row.name, row.group, ns(row.baseline.median), ns(row.candidate.median), fmt(row.ratio, 3),
                ...common, fmt(row.p, 3), row.verdict, digest];
    });
    return { header, table };
}

export function renderText({ header, table }) {
    const widths = header.map((title, column) => Math.max(title.length, ...table.map(cells => cells[column].length)));
    const line = cells => cells.map((cell, column) => cell.padEnd(widths[column])).join('  ');
    return [line(header), ...table.map(line)].join('\n');
}

export function renderMarkdown({ header, table }) {
    return [`| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`, ...table.map(cells => `| ${cells.join(' | ')} |`)].join('\n') + '\n';
}

export function renderSummary(rows) {
    const count = verdict => rows.filter(row => row.verdict === verdict).length;
    const unadjusted = rows.filter(row => row.p <= 0.05).length;
    const adjusted = rows.filter(row => row.pHolm <= 0.05).length;
    const minimum = Math.min(...rows.map(row => row.p));
    return `${count('faster')} faster, ${count('SLOWER')} slower, ${count(NO_DIFFERENCE)} with ${NO_DIFFERENCE} of ${rows.length}; `
        + `digest mismatches: ${rows.filter(row => !row.sameDigest).length}\n`
        + `Verdicts are screening labels from ${rows.length} separate tests (unadjusted p <= 0.05 and shift >= 3%), `
        + `not proof of equivalence or of improvement. p <= 0.05 for ${unadjusted} cases, Holm-adjusted p <= 0.05 for ${adjusted} `
        + `(smallest unadjusted p ${fmt(minimum, 4)}).`;
}
