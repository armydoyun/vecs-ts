# vecs-ts contributor instructions

Recovered from the published npm package vecs-ts@1.6.0. Original TypeScript implementation and public API are the baseline. See `docs/HANDOFF.md` for Korean project context and priorities.

- Prefer simple, explicit TypeScript and fixed-dimension arithmetic. Avoid deep inheritance, unnecessary abstractions, frameworks, or new runtime dependencies. Use four-space indentation and ES modules.
- Preserve existing consumer behavior unless a documented bug or an explicitly approved breaking change warrants a change. Establish mathematical conventions before changing rotation, integer conversion, or numerical edge-case policies.
- Install with `npm install` (commit a verified lockfile when generated); run `npm run typecheck`, `npm test`, and `npm run test:known`. The last command is intentionally failing at the recovery baseline; do not suppress failures or redefine expected results to fit implementation.
- Reproduce each defect with a failing test before fixing it; verify source and generated declarations, package entry points, and actual import behavior. Distinguish direct execution from inspection and untested hypotheses.
- Use scoped branches and draft PRs. Keep product changes separate from infrastructure and documentation. Report actual test results, remaining risks, API/semver impact, and next work. Do not merge or publish npm releases without explicit user authorization.
