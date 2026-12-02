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
