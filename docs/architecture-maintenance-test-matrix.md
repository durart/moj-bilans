# 3.4.1 test matrix
All cases initially pending. Existing test suites are reused; add targeted tests only for confirmed gaps.
| ID | Scenario | Critical | Evidence target |
|---|---|---|---|
| T01 | Existing diary read | yes | pending |
| T02 | Diary write/edit | yes | pending |
| T03 | Concurrent writer conflict | yes | pending |
| T04 | JSON export/import | yes | pending |
| T05 | Checkpoint restore | yes | pending |
| T06 | Legacy backup compatibility | yes | pending |
| T07 | Preview/production isolation | yes | pending |
| T08 | SW upgrade | yes | pending |
| T09 | Offline | yes | pending |
| T10 | Rollback | yes | pending |
| T11 | Nutrition calculations | yes | pending |
| T12 | Ingredient units | yes | pending |
| T13 | Portion scaling | yes | pending |
| T14 | 1000 recipe catalog | yes | pending |
| T15 | Own recipe builder | yes | pending |
| T16 | Energy/TDEE | yes | pending |
| T17 | Goal calculator | yes | pending |
| T18 | Barcode | no | pending |
| T19 | Food search | no | pending |
| T20 | Favorites/copy | no | pending |
| T21 | Reports | no | pending |
| T22 | Performance benchmark | no | pending |
| T23 | Android navigation | no | pending |
| T24 | Public asset availability | yes | pending |
## Execution
Run npm test, release-contract and cache-transition checks, preview asset/parity checks, PWA browser suite, recipe content and nutrition audit. Record exact head SHA and workflow/job conclusions. Public HTTP and Android checks only after approved staging publication. Benchmark device and conditions must be recorded. Never use real user data in automated tests.
