# Recipe Book test matrix

48 defined cases; not a claim of passing results. Full content gates mandatory.

| ID | Scenario | Evidence |
|---|---|---|
| RB-01 | 30 real drafts resolve | Unit |
| RB-02 | unique stable IDs | Unit |
| RB-03 | breakfast count | Unit |
| RB-04 | lunch count | Unit |
| RB-05 | dinner count | Unit |
| RB-06 | easy count | Unit |
| RB-07 | medium count | Unit |
| RB-08 | inclusive 10 minute boundary | Unit |
| RB-09 | AND filters | Unit |
| RB-10 | invalid category | Unit |
| RB-11 | invalid time | Unit |
| RB-12 | invalid difficulty | Unit |
| RB-13 | unknown ingredient rejected | Unit |
| RB-14 | nonfinite grams rejected | Unit |
| RB-15 | zero grams rejected | Unit |
| RB-16 | duplicate ID rejected | Unit |
| RB-17 | duplicate title rejected | Unit |
| RB-18 | unknown ID | Unit |
| RB-19 | known ID | Unit |
| RB-20 | portion scales all nutrients | Unit |
| RB-21 | half portion | Unit |
| RB-22 | portion zero rejected | Unit |
| RB-23 | portion too large rejected | Unit |
| RB-24 | portion string rejected | Unit |
| RB-25 | portion arbitrary fraction rejected | Unit |
| RB-26 | nutrition reuses existing calculation | Unit |
| RB-27 | all macros finite | Unit |
| RB-28 | only actual reviewed image metadata | Unit |
| RB-29 | remote image rejected | Unit |
| RB-30 | traversal rejected | Unit |
| RB-31 | unreviewed photo rejected | Unit |
| RB-32 | valid metadata contract | Unit |
| RB-33 | v7 missing confirmations rejected | Unit |
| RB-34 | v7 empty confirmations valid | Unit |
| RB-35 | v7 future matching confirmation rejected | Unit |
| RB-36 | Mobile nav no overflow | Browser group |
| RB-37 | Filter combination and detail | Browser group |
| RB-38 | Cancel leaves diary unchanged | Browser group |
| RB-39 | Explicit portion add preserves user recipes | Browser group |
| RB-40 | Second tab write blocked | Browser group |
| RB-41 | Offline reopen and add | Browser group |
| RB-42 | Exact rollback to 3.3.0 | Pending qualification |
| RB-43 | Preview isolation and asset parity | Pending qualification |
| RB-44 | 1000 editorially reviewed recipes | Pending qualification |
| RB-45 | 1000 matching local rights-reviewed WebP files | Pending qualification |
| RB-46 | Image decoding and visual fit | Pending qualification |
| RB-47 | Optional offline image pack | Pending qualification |
| RB-48 | Physical Android acceptance | Pending qualification |

Expanded browser qualification: exact 3.3 update and rollback; explicit repair of old future flags; strict v7 invalid import; local photo decoding, displayed attribution and offline on-demand cache. Content gate independently checks photo SHA-256 and exact quantity. Full release intentionally blocked; optional offline bulk pack and actual public mixed-version candidate remain pending. Initial two historic browser assertions expected five tabs/icons and were changed to exact six route identifiers; no suppression of old navigation coverage.

## Final text-only scope
Media cases RB-28–32 and RB-45–47 are superseded by no image elements, no exposed photo metadata, category label visibility online/offline and complete reviewed catalog. All diary, import, isolation and rollback cases remain mandatory.
