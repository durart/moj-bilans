# Data Integrity & Safety 3.2.1 — HLD / LLD / ADR
Baseline: d69e8ff18a9396858dcd3a3a0b2241b82ffca312. Standard 1.5. Production and committed preview stay unchanged until separate approvals.

## HLD
Existing UI -> synchronous mutation coordinator -> shared validation -> scoped localStorage. IndexedDB retains local backups and food catalog. No backend, schema migration or new runtime dependency.

## LLD — writer coordination
An exclusive Web Locks session per storage key retains synchronous mutation API (recipe and UI callers depend on boolean results). A second tab or unsupported browser fails closed for writes. Capture exact original raw string in the initial read; compare before every write and read back after writing. Release on pagehide, reacquire on persisted pageshow. Reload after external changes. Legacy tabs that ignore Web Locks cannot be fully coordinated; close old instances before upgrading. No unsafe fallback.

## ADR
01 retain local-first; 02 retain keys and v6 schema; 03 exclusive writer session, no auto merge; 04 shared validation; 05 verified recovery point before restore; 06 fail closed on conflicts; 07 remove automatic main publisher; 08 rehearse rollback without restoring old data. No publication authorized.

## Rollback
Export current JSON outside browser, close old tabs, revert only approved production changes with fresh cache revision. Preserve diary key and IndexedDB. Test 3.2.0 reading current v6 data before approval. Do not clear origin data.

## LLD — validation
The existing backup validator is the common contract for startup, mutations and compact JSON exports. A common byte cap matches file import. Invalid or oversized existing records are not rewritten; the original bytes may be downloaded as a clearly labelled rescue file, not a validated backup. Legacy string EAN values up to 14 characters remain readable; new EANs still use Smart Barcode rules. No automatic pruning to fit limits. The actual browser quota may be lower than the cap.

## LLD — restore and recovery
Validate input and normalized candidate, display current/replacement counts and request confirmation. While restoring, reject normal mutations and additional restores. Wait for pending daily backup, create a unique IndexedDB checkpoint with exact original raw bytes plus validated v6 snapshot, read it back and validate, then recheck writer ownership and original bytes before replacing. Daily rotation excludes pre-restore checkpoints; no automatic deletion of these checkpoints. Failure stops restore; if final localStorage write fails, revert in-memory state and retain the checkpoint. Storage quota can prevent checkpoint creation; export outside the browser before retrying. Checkpoints share the browser origin and are not an independent disaster-recovery backup.

## CI/CD architecture
All 13 existing workflows reviewed. The legacy branch-specific job that pushed directly to main is removed, with its hardcoded live-preview checker. Candidate artifacts are named by commit SHA and tested for exact byte parity (except deterministic HTML, manifest and cache transforms). The existing preview directory on main is not modified here. Publication requires separately approved preview-only PR, independent public verification and later production PR approval. A preview-only PR based on 3.2.0 still needs independent verification of its committed assets because the old workflow rebuilds preview from root. No repository permissions/settings changed.

## Verification and release gates
Run npm test, full existing browser regression, new data-integrity browser scenarios, exact artifact parity and baseline schema rollback comparison. The 80-scenario acceptance matrix is a plan, not a claim of 80 executed tests. Manual Android, public staging/prod checks and full cache rollback rehearsal require separate evidence and approval. No merge or publication from this work branch.

Storage health uses UTF-8 byte size of the persisted diary and writer status, not a purported localStorage quota. Exports compare exact baseline before generating a regular backup, including in read-only tabs. Daily backup rechecks writer and raw data after opening IndexedDB. Legacy 3.2.0 does not understand protected checkpoint retention; export critical checkpoints outside the browser before rollback.

Browser rollback rehearsal serves the exact 3.2.0 Git archive with a fresh rollback cache revision on the local test origin, after writing data in 3.2.1. It must prove version, raw diary retention, offline restart and subsequent write in 3.2.0. It is not a live production rollback.

Additional regression covers 10,000 synthetic diary entries, hostile imported text and prototype keys, offline import, stale export, parallel restore attempts, and retention of pre-restore checkpoints during daily rotation. The matrix maps each scenario to its intended evidence; actual BFCache and close-during-checkpoint are not directly measured by simulated page lifecycle tests.

Restore-request ownership is acquired before asynchronous file/IndexedDB reads, not only before the final replacement. This prevents a second selection from becoming a delayed second restore after the first completes. Ordinary mutations are blocked until the request finishes.

Additional staging qualification: B19 closes a real browser tab after a real IndexedDB checkpoint transaction commits but before the application's continuation verifies it, then reopens, checks exact old bytes and checkpoint, and retries. B20 enables Chromium BFCache, navigates away, writes in another tab, then goes back and distinguishes true persisted pageshow from reload. No claim of actual BFCache use unless the log explicitly confirms it. These tests do not alter runtime assets.

Exact staging qualification also runs against the committed preview-only archive 73979c66a71daad1b4d3e6d401613fcd2eadc0d1, without rebuilding preview from its production root. Test serves the archive locally, hashes the 64 resources of each environment and exercises production 3.2.0 / staging 3.2.1 side by side, including offline and checkpoint namespace isolation. It is not a public deployment.
