import { existsSync, readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';

// Files that every published tarball must contain besides dist/ and src/.
export const requiredFiles = ['package.json', 'README.md', 'tsconfig.json', 'docs/CONTRACTS.md'];

// Development files that must never be published.
export const forbiddenPatterns = [
    /^tests\//, /^benchmarks\//, /^scripts\//, /^\.github\//, /^node_modules\//, /^\.tmp\//,
    /^AGENTS\.md$/, /^package-lock\.json$/, /^\.gitignore$/, /\.tgz$/, /\.log$/, /\.tsbuildinfo$/,
];

// An owner-approved licence file is the only addition allowed beyond the list above.
const licenseFile = /^(LICENSE|LICENCE)(\.(md|txt))?$/i;

/**
 * Compares a tarball file list with the intended package contents.
 * @param {string[]} files tarball paths, relative to the package root
 * @param {{ dist: string[], src: string[] }} expected tracked dist/ and src/ file names
 * @returns {string[]} problems; empty when the list is acceptable
 */
export function inspectPackageFiles(files, expected) {
    const problems = [];
    const present = new Set(files);
    const required = [
        ...requiredFiles,
        ...expected.dist.map(file => `dist/${file}`),
        ...expected.src.map(file => `src/${file}`),
    ];
    for (const file of required) {
        if (!present.has(file)) {
            problems.push(`missing required file: ${file}`);
        }
    }
    const allowed = new Set(required);
    for (const file of files) {
        if (allowed.has(file) || licenseFile.test(file)) {
            continue;
        }
        const forbidden = forbiddenPatterns.some(pattern => pattern.test(file));
        problems.push(`${forbidden ? 'forbidden development file' : 'unexpected file'}: ${file}`);
    }
    return problems;
}

/**
 * Finds relative Markdown links that do not resolve inside the tarball.
 * @param {string} file packaged Markdown path
 * @param {string} text its content
 * @param {Set<string>} present tarball paths
 */
export function brokenRelativeLinks(file, text, present) {
    const problems = [];
    for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const target = match[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) {
            continue;
        }
        const path = posix.normalize(posix.join(dirname(file), target.split('#')[0]));
        if (!present.has(path)) {
            problems.push(`${file}: relative link ${target} does not resolve inside the package`);
        }
    }
    return problems;
}

/** Reads package.json and checks the policy fields that consumers rely on. */
export function inspectManifest(manifest) {
    const problems = [];
    const expect = (field, value) => {
        if (JSON.stringify(manifest[field]) !== JSON.stringify(value)) {
            problems.push(`package.json ${field} must be ${JSON.stringify(value)}`);
        }
    };
    expect('type', 'module');
    expect('main', 'dist/vec.js');
    expect('types', 'dist/vec.d.ts');
    if ('exports' in manifest) {
        problems.push('package.json must not define exports (it would block existing deep imports)');
    }
    if (manifest.dependencies && Object.keys(manifest.dependencies).length > 0) {
        problems.push('package.json must not declare runtime dependencies');
    }
    return problems;
}

export function readManifest(root) {
    const path = `${root}/package.json`;
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}
