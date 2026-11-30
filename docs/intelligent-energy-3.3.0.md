# Intelligent Energy Balance 3.3.0 — HLD / LLD / ADR
Baseline a58071ce47cdbe7d56993265aa529f265635573b; standard 1.5. Local-first, no external service. No staging or production publication authorized.
## HLD
Diary -> existing history aggregator -> existing energy engine -> report UI. Weight trend uses existing NPBody25 EMA. Future assistant and Smart Fridge consume a read-only nutrition context, not a second diary.
## LLD stage 1
Optional dayConfirmations array of ISO dates, absent for legacy users. Backups carrying the field are schema 7; ordinary legacy snapshots remain schema 6. Confirm only existing food entries, not future or empty days. Any change to entries of a confirmed date invalidates that date in the same guarded mutation. Restore validates dates and replaces confirmation set; legacy imports clear confirmations with explicit notice and pre-restore checkpoint. No additional storage key, no unguarded write.
## ADR
01 reuse engines; 02 local-only; 03 explicit confirmation, not inferred; 04 schema 7 only when metadata exists; 05 no automatic goal modification; 06 no Garmin dependency; 07 preserve existing reports; 08 rollback must preserve confirmation metadata with compatibility adapter, not raw 3.2.1 downgrade; 09 read-only future context; 10 no image or recipe assets in 3.3.0.

## LLD stage 2
History range adds lastWeek (strictly completed Mon–Sun), 28d and 90d, preserves all old ranges. Energy.report delegates twice to existing summarize: recorded pairs are provisional, confirmed pairs are explicitly confirmed food days with recorded expenditure. Each denominator is visible. No missing day is imputed. Compare full-week sums only when both weeks have seven confirmed pairs. Existing edit form and history charts stay intact.

## LLD stage 3
NPBody25.periodProgress reuses normalizedWeights and existing time-aware 7-day half-life EMA. Warm-up uses prior measurements; selected period uses actual observed dates, minimum 3 observations spanning 7 days. No extrapolation. Compare directions only with full paired coverage and actual measurements at the period endpoints; no causal claim or fat-mass estimate. Existing body report retained.

## LLD stage 4
Retrospective TDEE heuristic only for the last 28 completed calendar days, all 28 confirmed food logs, at least 8 valid weights distributed with gaps <=7 days and endpoints within 3 days. Stricter than proposed 24/28 because missing intake days are not an unbiased sample. Fit weight slope by least squares solely for energy-equivalent estimation, not for display or replacement of EMA. Estimate = average confirmed intake − 7700 * slope kg/day. Suppress excessive rates, residual noise and implausible/uncertain estimates; round to 50 kcal, show heuristic sensitivity range, not a statistical CI or clinical measure. No target change. Static energy equivalents have known limitations (Hall et al., https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593/); no prediction or clinical recommendation. Nutrition context v1 returns frozen today goals, consumed and signed remaining per nutrient (null if incomplete), confirmation, logged count, trend and optional estimate. No new persisted state. Future Smart Fridge uses existing recipe calculation, stable ingredient IDs and user-selected portions; 200 recipes/photos are deferred to 3.4.1.

## LLD stage 5 — release and rollback
Use a temporary archive of the exact 3.2.1 production commit with a minimal schema-7 compatibility adapter: existing write coordinator remains, confirmation metadata is serialized/validated and invalidated on food mutation; restore understands v7. Fresh rollback cache. Never downgrade to unmodified 3.2.1 after schema 7 exists. Build and verify with release-tests/build-energy-rollback.mjs and stability browser; actual deployment would need separate authorization. Matrix includes direct unit and browser cases plus pending physical and public qualification.

Confirmed-pair summary displays separate mean intake/expenditure, balance and count; legacy unconfirmed days remain provisional. Context also exposes the existing weight target, with no hard-coded user values. Legacy cache assertions use exact HTML/SW reference parity instead of stale fixed version strings.

Expanded browser qualification exercises exact 3.2.1 to 3.3.0 PWA update, malformed v7 rejection, same-date food edit invalidation, isolated preview confirmation and explicit unavailable comparison when full weekly data are missing.

## Exact staging qualification
Preview-only candidate 1edfa783a28f801f8bf5bab1a594542114353814 from runtime e45170fc6b584fae03f1dc1c8a96fbc8a7bba432. 241 non-preview blobs remain unchanged; 64 assets, 61 exact and three deterministic environment transformations. New browser test archives the exact candidate (never rebuilds its preview), serves 3.2.1 and 3.3.0 together, checks all 128 served assets by SHA-256, full-week comparison, eight invalid v7 imports, v6/v7 checkpoint compatibility, TDEE context, and offline confirmation isolation. Rollback browser test now exports/reimports v7 and checks food edit invalidation after compatibility downgrade. No runtime edits in this qualification.
