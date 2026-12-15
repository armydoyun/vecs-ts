// Recomputes every statistic from an archived result file written by run.mjs --out.
//   node benchmarks/report.mjs <result.json> [--markdown FILE.md] [--json]
import { readFileSync, writeFileSync } from 'node:fs';
import { SCHEMA, renderMarkdown, renderSummary, renderTable, renderText, summarize } from './stats.mjs';

const args = process.argv.slice(2);
const file = args.find(arg => !arg.startsWith('--') && args[args.indexOf(arg) - 1] !== '--markdown');
if (!file) throw new Error('usage: node benchmarks/report.mjs <result.json> [--markdown FILE.md] [--json]');
const archive = JSON.parse(readFileSync(file, 'utf8'));
if (archive.schema !== SCHEMA) throw new Error(`unsupported schema ${archive.schema}`);
const rows = summarize(archive);
if (args.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
} else {
    const view = renderTable(rows, { extended: true });
    console.log(`${archive.baseline.label}: ${archive.baseline.revision}  ->  ${archive.candidate.label}: ${archive.candidate.revision}`);
    console.log(renderText(view));
    console.log(`\n${renderSummary(rows)}`);
    const index = args.indexOf('--markdown');
    if (index !== -1) writeFileSync(args[index + 1], renderMarkdown(view));
}
if (rows.some(row => !row.sameDigest)) process.exitCode = 2;
