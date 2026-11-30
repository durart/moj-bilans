# Intelligent Energy Balance test matrix
Planned scenario count: 80. Tests not claimed passed until exact commit CI. Browser/public scenarios may require separate staging approval.

| ID | Scenario | Evidence |
|---|---|---|
| IE-01 | confirm date | tests/intelligent-energy.test.mjs |
| IE-02 | unconfirm | tests/intelligent-energy.test.mjs |
| IE-03 | empty day rejected | tests/intelligent-energy.test.mjs |
| IE-04 | future day rejected | tests/intelligent-energy.test.mjs |
| IE-05 | duplicate confirmation rejected | tests/intelligent-energy.test.mjs |
| IE-06 | bad calendar date rejected | tests/intelligent-energy.test.mjs |
| IE-07 | non-array rejected | tests/intelligent-energy.test.mjs |
| IE-08 | missing kcal rejected | tests/intelligent-energy.test.mjs |
| IE-09 | missing date rejected | tests/intelligent-energy.test.mjs |
| IE-10 | confirmation survives unrelated mutation | tests/intelligent-energy.test.mjs |
| IE-11 | edit invalidates | tests/intelligent-energy.test.mjs |
| IE-12 | delete invalidates | tests/intelligent-energy.test.mjs |
| IE-13 | copy to confirmed date invalidates | tests/intelligent-energy.test.mjs |
| IE-14 | change other date preserves | tests/intelligent-energy.test.mjs |
| IE-15 | legacy snapshot remains v6 | tests/intelligent-energy.test.mjs |
| IE-16 | new snapshot v7 | tests/intelligent-energy.test.mjs |
| IE-17 | v7 round trip | tests/intelligent-energy.test.mjs |
| IE-18 | v6 with confirmations rejected | tests/intelligent-energy.test.mjs |
| IE-19 | state initialization preserves confirmations | tests/intelligent-energy.test.mjs |
| IE-20 | legacy initialization has no confirmations | tests/intelligent-energy.test.mjs |
| IE-21 | last full week Monday | tests/intelligent-energy.test.mjs |
| IE-22 | last full week Sunday | tests/intelligent-energy.test.mjs |
| IE-23 | year boundary week | tests/intelligent-energy.test.mjs |
| IE-24 | DST range 7 | tests/intelligent-energy.test.mjs |
| IE-25 | 28 range | tests/intelligent-energy.test.mjs |
| IE-26 | 90 range | tests/intelligent-energy.test.mjs |
| IE-27 | legacy 30 range | tests/intelligent-energy.test.mjs |
| IE-28 | recorded but unconfirmed pair | tests/intelligent-energy.test.mjs |
| IE-29 | confirmed pair | tests/intelligent-energy.test.mjs |
| IE-30 | missing expenditure | tests/intelligent-energy.test.mjs |
| IE-31 | missing intake | tests/intelligent-energy.test.mjs |
| IE-32 | zero active valid | tests/intelligent-energy.test.mjs |
| IE-33 | surplus | tests/intelligent-energy.test.mjs |
| IE-34 | all paired sum | tests/intelligent-energy.test.mjs |
| IE-35 | paired denominator | tests/intelligent-energy.test.mjs |
| IE-36 | future intake excluded | tests/intelligent-energy.test.mjs |
| IE-37 | no weights | tests/intelligent-energy.test.mjs |
| IE-38 | one weight | tests/intelligent-energy.test.mjs |
| IE-39 | short span | tests/intelligent-energy.test.mjs |
| IE-40 | existing EMA reused | tests/intelligent-energy.test.mjs |
| IE-41 | negative weight direction | tests/intelligent-energy.test.mjs |
| IE-42 | positive weight direction | tests/intelligent-energy.test.mjs |
| IE-43 | stable weight direction | tests/intelligent-energy.test.mjs |
| IE-44 | no future weight | tests/intelligent-energy.test.mjs |
| IE-45 | duplicate date normalization | tests/intelligent-energy.test.mjs |
| IE-46 | TDEE full data stable | tests/intelligent-energy.test.mjs |
| IE-47 | TDEE losing weight | tests/intelligent-energy.test.mjs |
| IE-48 | TDEE gaining weight | tests/intelligent-energy.test.mjs |
| IE-49 | TDEE missing confirmation | tests/intelligent-energy.test.mjs |
| IE-50 | TDEE only 24 confirmed | tests/intelligent-energy.test.mjs |
| IE-51 | TDEE missing weights | tests/intelligent-energy.test.mjs |
| IE-52 | TDEE clustered weights | tests/intelligent-energy.test.mjs |
| IE-53 | TDEE rapid change rejected | tests/intelligent-energy.test.mjs |
| IE-54 | TDEE noisy data rejected | tests/intelligent-energy.test.mjs |
| IE-55 | TDEE wrong period | tests/intelligent-energy.test.mjs |
| IE-56 | TDEE range contains value | tests/intelligent-energy.test.mjs |
| IE-57 | TDEE no goal mutation | tests/intelligent-energy.test.mjs |
| IE-58 | context remaining signed | tests/intelligent-energy.test.mjs |
| IE-59 | context missing macro not zero | tests/intelligent-energy.test.mjs |
| IE-60 | context empty diary is recorded zero | tests/intelligent-energy.test.mjs |
| IE-61 | context empty diary not confirmed | tests/intelligent-energy.test.mjs |
| IE-62 | context missing target | tests/intelligent-energy.test.mjs |
| IE-63 | context frozen | tests/intelligent-energy.test.mjs |
| IE-64 | context no hard-coded goals | tests/intelligent-energy.test.mjs |
| IE-65 | Confirm day through UI | stability browser |
| IE-66 | Context read-only in browser | stability browser |
| IE-67 | 28-day report UI | stability browser |
| IE-68 | JSON v7 export | stability browser |
| IE-69 | JSON v7 restore | stability browser |
| IE-70 | Offline confirmation retained | stability browser |
| IE-71 | Offline toggle | stability browser |
| IE-72 | Compatible rollback PWA | stability browser |
| IE-73 | Rollback preserves metadata on write | stability browser |
| IE-74 | Invalid v7 import blocks | stability browser (full-week incomplete comparison only) |
| IE-75 | Same-date edit invalidates in browser | stability browser (full-week incomplete comparison only) |
| IE-76 | Staging isolated confirmation | stability browser (full-week incomplete comparison only) |
| IE-77 | Full previous-week comparison | intelligent-energy-mixed-staging.mjs, exact committed archive |
| IE-78 | Public staging hashes | after approval |
| IE-79 | Android physical acceptance | after approval |
| IE-80 | Public production hashes | after approval |

Additional direct staging qualification: eight malformed v7 imports; v6 restore checkpoint retains original v7 confirmations; restored v7 preserves all dates; TDEE result and context without mutation; exact archived mixed versions and offline independent confirmation; rollback v7 export/import and invalidation on edit. These are additional evidence for existing safety criteria, not a claim that all 80 cases have passed.
