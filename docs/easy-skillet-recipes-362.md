# Easy Skillet Recipes 3.6.2

Baseline: 1eeabfe0ecb8c33610646bb4071cf192325cea97.

Add six original one-pan breakfast recipes (one serving, 15–25 minutes) and six one-pot lunches (one serving, 25–30 minutes) using existing food IDs and nutrition calculation. Preserve all 1000 previous recipe records and their IDs. New total: 1012 (306 breakfast, 406 lunch, 300 dinner). No schema, storage, external API or dependency changes. Seasonings to taste excluded from estimated nutrition; yields and times are desk estimates, not cooking trials. Existing preview tree remains pinned until separately qualified; CI rebuilds a candidate preview from the branch. Cache revision is bumped, with existing production/preview namespaces preserved.

Qualification: existing unit, nutrition, release, browser, offline and isolation checks plus twelve new catalog and ingredient matching scenarios. Rollback: restore prior release sources with a fresh scoped cache revision; no data migration or deletion. Production requires explicit approval.

Expanded scope after successful CI of c6b6b68dbbfcba3f03a000368a82bd338fb55829 (12/12). All 1006 records from that commit are preserved; six lunches are added. Red beans are classified as legumes for the existing finder. Added lunch-filter, detail and cancel browser assertions. No production publication.

## Final release qualification

Public staging commit ef96b54d1ab4de09591920bb998ef1f75405a170; preview tree 4550d705eaa1146a7a060ab76ed0e636a9eb2534. Staging PR #53: 8/8 CI passed; 295 outside-preview files unchanged. Public qualification workflow 47081309836 passed all 73 exact SHA-256 asset comparisons and real public browser tests for version, recipe finder, scoped caches, offline and isolated synthetic local data. User explicitly confirmed all nine Android staging acceptance tests on 2026-12-03. Production candidate must retain this exact preview tree. Production 3.6.1 runtime baseline remains unchanged until explicit production approval. Final CI is required on the reconciled candidate. Rollback: restore 3.6.1 runtime from ef96b54d1ab4de09591920bb998ef1f75405a170 without changing the accepted preview tree, use fresh production cache revision, preserve all local state; verify offline and version after rollback. Residual risk: estimated food values and yield; no cooking trial. No production authorization yet.
