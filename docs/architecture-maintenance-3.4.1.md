# Architecture & Maintenance 3.4.1
## Baseline
Production 5fb9a2da91c7e9f61c95a8f87d982a9fe058402f; tree a969606a901366a9da2028541ef5178a8f2f1577. Standard 1.5 (2026-11-27). No publication authorized.
## HLD
Static GitHub Pages PWA, local-first. UI index.html/app.js and feature modules delegate to domain modules. No backend. Service worker caches scoped runtime assets. User diary in localStorage, recovery checkpoints in IndexedDB. Production and preview share an origin: namespaces are logical isolation, not a security boundary.
## LLD
app.js orchestrates UI, diary state and guarded persistence; domain/storage.js uses exclusive Web Locks keyed by storage key, baseline comparison and read-after-write. domain/diary-state.js and backup-validation.js preserve historical records. domain/energy-balance.js and ui/energy-balance.js implement existing energy analysis. recipe-book.mjs renders catalog; domain/recipe-book.mjs resolves BASIC_FOODS and delegates nutrition to domain/recipes.js; data/recipe-book-pilot.mjs supplies 1000 records. build-staging.mjs derives preview from SW asset list; release-contract.mjs checks version and cache transitions. No schema migration.
## ADR
1. Keep local-first and existing infrastructure.
2. Reuse energy and nutrition algorithms; no new engines.
3. Refactor only verified defects, not file size alone.
4. Preserve data keys, JSON schema and historical records.
5. Keep existing logical namespaces; separate origin requires explicit architectural decision.
6. Verify source quantity units before changing labels or nutrient math; preserve historical entries.
7. Keep all regression coverage; do not remove legacy workflows without equivalent evidence.
8. Rollback to baseline via reviewed revert, not destructive reset; user backup separate from code rollback.
## Audit register
ARCH-01 app.js orchestration: inspect imports and duplicated responsibilities; no size target.
ARCH-02 np-v2, np21, prototypes: retain until dependency and public URL impact proven.
ARCH-03 catalog: benchmark before optimizing.
ARCH-04 roadmap and current documentation updated; historical documents retained as history.
ARCH-05 14 workflow definitions: inspect triggers and test overlap.
ARCH-06 same-origin logical isolation: verify keys, DB, locks, SW scope, cache and import.
FUNC-01 milk products use ml while catalog field is grams: establish source semantics before correction.
## Gates
90% weighted scope, 100% critical criteria and all mandatory tests passing. No claim of passing tests without evidence. Public staging and Android acceptance require separate publication approval.
