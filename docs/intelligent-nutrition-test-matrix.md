# Intelligent Nutrition Assistant test matrix

98 planned/implemented scenarios, including unit cases, grouped browser assertions and deployment acceptance. Results require exact CI evidence.

| ID | Scenario | Evidence |
|---|---|---|
| NA-01 | unavailable advice | tests/intelligent-nutrition.test.mjs |
| NA-02 | empty diary | tests/intelligent-nutrition.test.mjs |
| NA-03 | confirmed summary only | tests/intelligent-nutrition.test.mjs |
| NA-04 | protein advice | tests/intelligent-nutrition.test.mjs |
| NA-05 | goal exactly reached | tests/intelligent-nutrition.test.mjs |
| NA-06 | goal exceeded no compensation | tests/intelligent-nutrition.test.mjs |
| NA-07 | missing macro warning | tests/intelligent-nutrition.test.mjs |
| NA-08 | estimated entry warning | tests/intelligent-nutrition.test.mjs |
| NA-09 | legacy recipe warning | tests/intelligent-nutrition.test.mjs |
| NA-10 | no historical TDEE | tests/intelligent-nutrition.test.mjs |
| NA-11 | available TDEE | tests/intelligent-nutrition.test.mjs |
| NA-12 | trend opposite reduction | tests/intelligent-nutrition.test.mjs |
| NA-13 | trend opposite gain | tests/intelligent-nutrition.test.mjs |
| NA-14 | trend aligned | tests/intelligent-nutrition.test.mjs |
| NA-15 | trend noise suppressed | tests/intelligent-nutrition.test.mjs |
| NA-16 | valid candidate | tests/intelligent-nutrition.test.mjs |
| NA-17 | invalid source | tests/intelligent-nutrition.test.mjs |
| NA-18 | invalid id | tests/intelligent-nutrition.test.mjs |
| NA-19 | invalid grams | tests/intelligent-nutrition.test.mjs |
| NA-20 | invalid nutrient | tests/intelligent-nutrition.test.mjs |
| NA-21 | zero nutrient valid | tests/intelligent-nutrition.test.mjs |
| NA-22 | unknown nutrient valid | tests/intelligent-nutrition.test.mjs |
| NA-23 | missing nutrient invalid | tests/intelligent-nutrition.test.mjs |
| NA-24 | invalid allergen | tests/intelligent-nutrition.test.mjs |
| NA-25 | base portion | tests/intelligent-nutrition.test.mjs |
| NA-26 | half portion | tests/intelligent-nutrition.test.mjs |
| NA-27 | larger portion | tests/intelligent-nutrition.test.mjs |
| NA-28 | portion rejected below range | tests/intelligent-nutrition.test.mjs |
| NA-29 | portion rejected above range | tests/intelligent-nutrition.test.mjs |
| NA-30 | portion string rejected | tests/intelligent-nutrition.test.mjs |
| NA-31 | remaining energy | tests/intelligent-nutrition.test.mjs |
| NA-32 | protein contribution | tests/intelligent-nutrition.test.mjs |
| NA-33 | unknown stays null | tests/intelligent-nutrition.test.mjs |
| NA-34 | partial candidate no score | tests/intelligent-nutrition.test.mjs |
| NA-35 | partial context no score | tests/intelligent-nutrition.test.mjs |
| NA-36 | empty context no score | tests/intelligent-nutrition.test.mjs |
| NA-37 | confirmed context no score | tests/intelligent-nutrition.test.mjs |
| NA-38 | over target no score | tests/intelligent-nutrition.test.mjs |
| NA-39 | score not lowest calories | tests/intelligent-nutrition.test.mjs |
| NA-40 | estimate less reliable | tests/intelligent-nutrition.test.mjs |
| NA-41 | estimate score penalty | tests/intelligent-nutrition.test.mjs |
| NA-42 | estimated diary reliability | tests/intelligent-nutrition.test.mjs |
| NA-43 | exclusion normalizes case | tests/intelligent-nutrition.test.mjs |
| NA-44 | exclude stable ingredient id | tests/intelligent-nutrition.test.mjs |
| NA-45 | exclude unknown ingredients | tests/intelligent-nutrition.test.mjs |
| NA-46 | other name passes | tests/intelligent-nutrition.test.mjs |
| NA-47 | unknown allergen rejected | tests/intelligent-nutrition.test.mjs |
| NA-48 | known matching allergen rejected | tests/intelligent-nutrition.test.mjs |
| NA-49 | known other allergen allowed by declaration | tests/intelligent-nutrition.test.mjs |
| NA-50 | invalid allergy fails closed | tests/intelligent-nutrition.test.mjs |
| NA-51 | confirmed no ranked meals | tests/intelligent-nutrition.test.mjs |
| NA-52 | dedup signature | tests/intelligent-nutrition.test.mjs |
| NA-53 | dedup keeps reliable | tests/intelligent-nutrition.test.mjs |
| NA-54 | deterministic tie | tests/intelligent-nutrition.test.mjs |
| NA-55 | no mutation | tests/intelligent-nutrition.test.mjs |
| NA-56 | group existing arithmetic | tests/intelligent-nutrition.test.mjs |
| NA-57 | group unknown macros retained | tests/intelligent-nutrition.test.mjs |
| NA-58 | group known zero retained | tests/intelligent-nutrition.test.mjs |
| NA-59 | empty group rejected | tests/intelligent-nutrition.test.mjs |
| NA-60 | catalog contract valid | tests/intelligent-nutrition.test.mjs |
| NA-61 | catalog correct portion | tests/intelligent-nutrition.test.mjs |
| NA-62 | catalog existing arithmetic | tests/intelligent-nutrition.test.mjs |
| NA-63 | catalog explicit ingredient id | tests/intelligent-nutrition.test.mjs |
| NA-64 | catalog remote image rejected | tests/intelligent-nutrition.test.mjs |
| NA-65 | catalog traversal rejected | tests/intelligent-nutrition.test.mjs |
| NA-66 | catalog missing id rejected | tests/intelligent-nutrition.test.mjs |
| NA-67 | catalog missing macro rejected | tests/intelligent-nutrition.test.mjs |
| NA-68 | catalog boolean nutrient rejected | tests/intelligent-nutrition.test.mjs |
| NA-69 | catalog numeric string nutrient rejected | tests/intelligent-nutrition.test.mjs |
| NA-70 | catalog missing instruction rejected | tests/intelligent-nutrition.test.mjs |
| NA-71 | catalog zero servings rejected | tests/intelligent-nutrition.test.mjs |
| NA-72 | catalog shared evaluator | tests/intelligent-nutrition.test.mjs |
| NA-73 | catalog allergen filter | tests/intelligent-nutrition.test.mjs |
| NA-74 | v7 valid | tests/intelligent-nutrition.test.mjs |
| NA-75 | v7 missing array rejected | tests/intelligent-nutrition.test.mjs |
| NA-76 | v7 empty array valid | tests/intelligent-nutrition.test.mjs |
| NA-77 | future matching confirmation rejected | tests/intelligent-nutrition.test.mjs |
| NA-78 | legacy stored future remains readable | tests/intelligent-nutrition.test.mjs |
| NA-79 | v6 legacy valid | tests/intelligent-nutrition.test.mjs |
| NA-80 | invalid device date rejected | tests/intelligent-nutrition.test.mjs |
| NA-81 | remove legacy future confirmation explicitly | tests/intelligent-nutrition.test.mjs |
| NA-82 | Exact 3.3 upgrade preserving legacy future metadata | stability browser |
| NA-83 | Explicit repair preserves meals | stability browser |
| NA-84 | Session allergy filter | stability browser |
| NA-85 | Session excluded names | stability browser |
| NA-86 | Scaled recipe addition and unchanged targets | stability browser |
| NA-87 | Malformed v7 import blocks | stability browser |
| NA-88 | Offline assistant and guarded addition | stability browser |
| NA-89 | Exact 3.3 rollback and offline write | stability browser |
| NA-90 | Assistant renders imported names as text | stability browser |
| NA-91 | Assistant second-tab guarded write | stability browser |
| NA-92 | Favorite scaled write | stability browser |
| NA-93 | Recent meal scaled write | stability browser |
| NA-94 | Session filters not persisted | stability browser |
| NA-95 | Physical staging acceptance | after explicit deployment approval |
| NA-96 | Public staging parity | after explicit deployment approval |
| NA-97 | Public production parity | after explicit deployment approval |
| NA-98 | Physical production acceptance | after explicit deployment approval |

Additional mixed-origin qualification: exact committed staging archive; independent 64/67 asset manifests; canceled add; partial macro display; 150% and offline 50% portions; second-tab guard; confirmed-day summary; ten invalid v7 imports; v6/v7 checkpoints and independent writes. These are grouped browser assertions, not additional independent unit tests.
