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
