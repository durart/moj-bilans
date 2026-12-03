# Easy Skillet Recipes 3.6.2

Baseline: 1eeabfe0ecb8c33610646bb4071cf192325cea97.

Add six original one-pan breakfast recipes (one serving, 15–25 minutes) and six one-pot lunches (one serving, 25–30 minutes) using existing food IDs and nutrition calculation. Preserve all 1000 previous recipe records and their IDs. New total: 1012 (306 breakfast, 406 lunch, 300 dinner). No schema, storage, external API or dependency changes. Seasonings to taste excluded from estimated nutrition; yields and times are desk estimates, not cooking trials. Existing preview tree remains pinned until separately qualified; CI rebuilds a candidate preview from the branch. Cache revision is bumped, with existing production/preview namespaces preserved.

Qualification: existing unit, nutrition, release, browser, offline and isolation checks plus twelve new catalog and ingredient matching scenarios. Rollback: restore prior release sources with a fresh scoped cache revision; no data migration or deletion. Production requires explicit approval.

Expanded scope after successful CI of c6b6b68dbbfcba3f03a000368a82bd338fb55829 (12/12). All 1006 records from that commit are preserved; six lunches are added. Red beans are classified as legumes for the existing finder. Added lunch-filter, detail and cancel browser assertions. No production publication.
