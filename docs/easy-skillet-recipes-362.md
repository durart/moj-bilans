# Easy Skillet Recipes 3.6.2

Baseline: 1eeabfe0ecb8c33610646bb4071cf192325cea97.

Add six original one-pan breakfast recipes (one serving, 15–25 minutes) using existing food IDs and nutrition calculation. Preserve all 1000 previous recipe records and their IDs. New total: 1006 (306 breakfast, 400 lunch, 300 dinner). No schema, storage, external API or dependency changes. Seasonings to taste excluded from estimated nutrition; yields and times are desk estimates, not cooking trials. Existing preview tree remains pinned until separately qualified; CI rebuilds a candidate preview from the branch. Cache revision is bumped, with existing production/preview namespaces preserved.

Qualification: existing unit, nutrition, release, browser, offline and isolation checks plus six new catalog and ingredient matching checks. Rollback: restore prior release sources with a fresh scoped cache revision; no data migration or deletion. Production requires explicit approval.
