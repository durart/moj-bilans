# Mój Bilans 3.5.0 — Smart Kitchen Scale: production release gate

## Scope and evidence
- Baseline: production 3.4.1 on main; staging 3.5.0-alpha.5 is reported working on a real Android device with MY_SCALE (connection, grams and form auto-fill). This is user-reported acceptance, not independent instrumentation.
- Release candidate must be based on the working alpha.5 modules in preview, **not** the alpha.6 diagnostic branch. Keep diagnostics PR #47 out of the release unless separately justified and approved.
- Preserve manual quantity input and explicit diary save; do not introduce backend, device identifier storage, GATT writes, or data migrations.

## Five release stages
1. Baseline inventory and impact analysis: compare preview alpha.5 with production 3.4.1; identify all relative imports, service worker scope, manifest paths, cache names, localStorage keys, and deployment assumptions.
2. Implement minimal production integration on this isolated release branch; remove preview-specific paths/labels, preserve existing data, make Bluetooth optional and progressive, and retain alpha.5 behavior.
3. Execute Node decoder/session tests, browser tests of exact production candidate, offline/upgrade/backup/diary regressions, negative permission tests, TARE zero, stale reading, manual override and no implicit save.
4. Security and rollback review: check isolation of production and preview, service worker cache upgrade, Bluetooth permissions, data persistence, and full revert procedure. Require 100% critical safety checks and at least 90% overall acceptance.
5. Prepare a production PR and GO/NO-GO report with exact commit SHA, CI evidence, artifact checksum, and Android acceptance matrix. **Do not merge, publish staging, or deploy production without explicit approval.**

## Open risks and acceptance gaps
- Alpha.5 physical success does not prove background reconnect, sleep/wake, revoked permission, offline behavior, or a broad device matrix.
- Protocol frame layout/checksum is inferred from captured MY_SCALE frames; a firmware variant may differ.
- The current preview-only tests do not establish safe production root service worker and cache migration.
- Confirm production storage key and backup compatibility with actual candidate before release.

## Required release decision
NO-GO until production candidate code, CI, exact artifact, Android checks and rollback verification are complete. No production modification is authorized by this planning branch.

## Implementation inventory (release branch)
- Production root: `index.html`, `sw.js`, `ui/kitchen-scale.mjs`, `domain/kitchen-scale-session.mjs`, `domain/kitchen-scale.mjs`.
- Browser regression: `release-tests/kitchen-scale-production-browser.mjs`; CI: `.github/workflows/kitchen-scale-production-candidate.yml`.
- Existing preview alpha.5 is unchanged; alpha.6 diagnostic modules and UI are not imported.
- The production opt-out key is `moj-bilans-scale-enabled-v1`; this is separate from preview's `moj-bilans-preview-scale-enabled-v1`.
- No changes to diary schema, backup serialization, recipe data or existing food search.

## Rollback runbook (not executed)
1. Preserve and validate a JSON backup of the existing production diary before any authorized release.
2. If release fails, revert the release merge commit using a separate rollback PR; restore root `index.html` and `sw.js` from the last verified 3.4.1 production commit, and remove only newly added root BLE modules if safe. Do not clear localStorage or delete diary records.
3. Rebuild and publish the verified previous root application only after explicit authorization. Verify Pages publication and the old app shell.
4. Check Service Worker activation, previous cache scope, offline reload, backup export/import and representative diary entries on Android. Avoid forcing cache deletion or `localStorage.clear()`.
5. The standalone `moj-bilans-scale-enabled-v1` preference may remain harmlessly in localStorage after rollback; no migration is required.

## Security review
- BLE permission is requested by an explicit Settings click; remembered reconnect is best-effort while the page is visible.
- BLE frames are validated and rejected on unexpected layout/checksum; zero and stale weights cannot be auto-applied.
- Existing manual input has precedence; no diary save is triggered by BLE input alone.
- No persistent device identifier, new network endpoint or BLE write characteristic is introduced.
- Remaining risks: device-specific firmware/protocol, Chrome Web Bluetooth permission retention, and service worker update behavior on real Android. Production candidate must not ship before CI and physical acceptance.

## Current decision
NO-GO pending CI completion, independent exact candidate verification, physical Android upgrade/offline acceptance and explicit release approval.
