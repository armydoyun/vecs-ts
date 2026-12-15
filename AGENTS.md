# vecs-ts contributor instructions

Recovered from the published npm package vecs-ts@1.6.0. Original TypeScript implementation and public API are the baseline. RECOVERY (00–05) is closed; the project is in EXPANSION. Detailed rules live in `docs/DEVELOPMENT.md` (policy), `docs/ISSUES.md` (known problems), `docs/CURRENT.md` (status) and `docs/ROADMAP.md`. Korean project context: `docs/HANDOFF.md`. This file lists only the mandatory rules; do not duplicate the details elsewhere.

## Code and verification
- Prefer simple, explicit TypeScript and fixed-dimension arithmetic. Avoid deep inheritance, unnecessary abstractions, frameworks, or new runtime dependencies (the runtime dependency count is zero). Use four-space indentation and ES modules.
- Install with `npm ci` (the lockfile is committed). Run `npm run typecheck`, `npm test`, `npm run verify` and `npm run test:known`. `test:known` fails intentionally only while a defect is registered in `scripts/known-defects.mjs` (currently none, so it passes); do not suppress, delete or redefine a registered assertion to fit the implementation.
- Reproduce each defect with a failing test before fixing it. Verify source, generated declarations, package entry points and real import behavior. Distinguish direct execution from code inspection and untested hypotheses. Never report a check you did not run.
- Performance claims require measurement (`npm run bench`); do not state them otherwise.

## Development cycle (owner-fixed; see DEVELOPMENT.md §6)
1. The coordinator designs the feature, API, mathematical contract, scope and acceptance criteria.
2. The implementation agent builds exactly that feature and opens a Draft PR.
3. The agent reports every defect and problem found along the way in the PR, in the format of DEVELOPMENT.md §7. With no findings, write "no additional defects found" together with the range inspected.
4. The coordinator verifies the feature independently and analyzes the reported defects.
5. Defects in the new feature and regressions caused by the change are fixed in the same PR.
6. A separate pre-existing defect is fixed in a separate PR immediately after the feature merges, provided the feature itself is mergeable. If the pre-existing defect prevents safe use of the feature, do not merge the feature PR.
7. Defects found by the coordinator follow the same path.
8. Do not start the next feature until confirmed defects are fixed and re-verified. No end-of-project bulk fixing. Proceeding with an open defect needs the owner's explicit exception.

## Scope and compatibility
- Stay inside the assigned scope. Do not fix pre-existing defects, change public API, or add features outside it; report them instead.
- Preserve consumer behavior unless a documented bug or an owner-approved breaking change warrants otherwise. Record the consumer impact of every bug fix. Establish mathematical conventions before changing rotation, integer conversion, or numerical edge-case policies, and do not invent new numerical policy.
- Issues needing a breaking change or an owner decision must be presented with concrete options, not decided silently.

## Pull requests and owner authority
- Use scoped branches and Draft PRs; commit the draft before the full test run and open the Draft PR first. Use Conventional Commits. Keep product, infrastructure and documentation changes separate.
- Report actual test results, remaining risks, API/semver impact and next work.
- Never push to `main`, force-push, auto-merge, publish to npm, change the package version, create tags, or change the license without explicit owner authorization. Version, license (the ISC/MIT conflict stays open) and publishing are owner decisions.
