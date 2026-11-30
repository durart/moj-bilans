# Data Integrity & Safety — acceptance matrix
80 planned scenarios. Coverage must be established by actual CI and later physical/public acceptance; this file is not a result report.

| ID | Area | Scenario | Expected result | Planned evidence |
|---|---|---|---|---|
| DI-01 | Concurrent write | Two same-origin writers | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-01/02 |
| DI-02 | Concurrent write | Stale second tab | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-01/02 |
| DI-03 | Concurrent write | Separate preview lock | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-03 |
| DI-04 | Concurrent write | Writer handover | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-04 |
| DI-05 | Concurrent write | No Web Locks | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-05 |
| DI-06 | Concurrent write | External legacy mutation | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-12 |
| DI-07 | Concurrent write | Storage event notice | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-01/02 |
| DI-08 | Concurrent write | Initial lock unavailable | No silent overwrite; conflict is blocked or isolation preserved | Browser DI-01/02 + storage unit |
| DI-09 | Concurrent write | Release on pagehide | No silent overwrite; conflict is blocked or isolation preserved | Browser B14 simulated pagehide |
| DI-10 | Concurrent write | Acquire on BFCache restore | No silent overwrite; conflict is blocked or isolation preserved | Browser B14 simulated persisted pageshow + B20 actual navigation; BFCache evidence logged separately |
| DI-11 | Concurrent write | Denied lock request | No silent overwrite; conflict is blocked or isolation preserved | Storage unit denied request |
| DI-12 | Concurrent write | Two write requests in same tab | No silent overwrite; conflict is blocked or isolation preserved | Browser B14 |
| DI-13 | Concurrent write | Import while normal mutation | No silent overwrite; conflict is blocked or isolation preserved | Browser B15 (after normal mutation) |
| DI-14 | Concurrent write | Normal mutation while restore | No silent overwrite; conflict is blocked or isolation preserved | Browser B15 |
| DI-15 | Concurrent write | Parallel import | No silent overwrite; conflict is blocked or isolation preserved | Browser B15 |
| DI-16 | Concurrent write | Close during checkpoint | No silent overwrite; conflict is blocked or isolation preserved | Browser B19 actual page close after checkpoint commit, before verification |
| DI-17 | Validation | Valid v6 snapshot | Valid accepted, invalid rejected without mutation | Backup unit + stability round-trip |
| DI-18 | Validation | Legacy missing version | Valid accepted, invalid rejected without mutation | Backup unit legacy |
| DI-19 | Validation | Malformed date | Valid accepted, invalid rejected without mutation | Backup unit + browser DI-06 |
| DI-20 | Validation | Negative nutrient | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-21 | Validation | Duplicate entry ID | Valid accepted, invalid rejected without mutation | Backup unit + stability malformed |
| DI-22 | Validation | Bad recipe | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-23 | Validation | Invalid weight | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-24 | Validation | Invalid water | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-25 | Validation | Invalid measurement | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-26 | Validation | Invalid favorite | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-27 | Validation | Invalid goal | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-28 | Validation | Invalid portion | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-29 | Validation | 501 favorite products | Valid accepted, invalid rejected without mutation | Backup unit + browser DI-06 |
| DI-30 | Validation | Numeric EAN | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-31 | Validation | Overlong EAN | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-32 | Validation | Byte limit | Valid accepted, invalid rejected without mutation | Backup unit |
| DI-33 | Recovery | Cancel import | No replacement without verified checkpoint; preserve data | Stability cancelled restore |
| DI-34 | Recovery | Bad JSON | No replacement without verified checkpoint; preserve data | Stability invalid JSON |
| DI-35 | Recovery | Malformed collection | No replacement without verified checkpoint; preserve data | Stability malformed collections |
| DI-36 | Recovery | Checkpoint failure | No replacement without verified checkpoint; preserve data | Browser DI-07 |
| DI-37 | Recovery | Readback mismatch | No replacement without verified checkpoint; preserve data | Browser DI-07b |
| DI-38 | Recovery | Exact raw checkpoint | No replacement without verified checkpoint; preserve data | Browser DI-08 |
| DI-39 | Recovery | Checkpoint unique ID | No replacement without verified checkpoint; preserve data | Browser B16 |
| DI-40 | Recovery | Checkpoint survives daily rotation | No replacement without verified checkpoint; preserve data | Browser B16 |
| DI-41 | Recovery | Final write quota failure | No replacement without verified checkpoint; preserve data | Browser DI-09 + stability quota |
| DI-42 | Recovery | Successful retry | No replacement without verified checkpoint; preserve data | Stability quota retry |
| DI-43 | Recovery | Export all collections | No replacement without verified checkpoint; preserve data | Stability JSON round-trip |
| DI-44 | Recovery | Legacy missing energy | No replacement without verified checkpoint; preserve data | Backup unit energy legacy + existing regression |
| DI-45 | Recovery | Preserve leading zero | No replacement without verified checkpoint; preserve data | Smart Barcode browser |
| DI-46 | Recovery | Restore local checkpoint | No replacement without verified checkpoint; preserve data | Stability local recovery point |
| DI-47 | Recovery | Corrupt startup rescue | No replacement without verified checkpoint; preserve data | Browser DI-13 |
| DI-48 | Recovery | Empty startup | No replacement without verified checkpoint; preserve data | Existing empty-context tests |
| DI-49 | Recovery | External mutation during checkpoint | No replacement without verified checkpoint; preserve data | Browser DI-12 |
| DI-50 | Recovery | No automatic deletion | No replacement without verified checkpoint; preserve data | Browser B16 |
| DI-51 | Storage failures | Quota meal | Explicit error, no false success or silent loss | Stage 1 data safety |
| DI-52 | Storage failures | Quota water | Explicit error, no false success or silent loss | Stage 1 data safety |
| DI-53 | Storage failures | Quota goals | Explicit error, no false success or silent loss | Stage 1 data safety |
| DI-54 | Storage failures | Quota entry edit | Explicit error, no false success or silent loss | Stage 1 data safety |
| DI-55 | Storage failures | Quota restore | Explicit error, no false success or silent loss | Stage 1 + browser DI-09 |
| DI-56 | Storage failures | Read denied | Explicit error, no false success or silent loss | Storage unit unavailable |
| DI-57 | Storage failures | Readback mismatch | Explicit error, no false success or silent loss | Storage unit readback mismatch |
| DI-58 | Storage failures | Corrupt raw JSON | Explicit error, no false success or silent loss | Storage unit malformed JSON |
| DI-59 | Storage failures | Invalid stored collection | Explicit error, no false success or silent loss | Browser DI-13 |
| DI-60 | Storage failures | Large valid fixture | Explicit error, no false success or silent loss | Browser B18 |
| DI-61 | PWA and cache | Offline reopen | Correct version, offline availability and data preserved | Stability + browser DI-11 |
| DI-62 | PWA and cache | Offline save | Correct version, offline availability and data preserved | Browser DI-11 |
| DI-63 | PWA and cache | Offline barcode | Correct version, offline availability and data preserved | Smart Barcode browser |
| DI-64 | PWA and cache | Two independent cache scopes | Correct version, offline availability and data preserved | Stability + browser DI-03 |
| DI-65 | PWA and cache | Update with user consent | Correct version, offline availability and data preserved | Stability manual activation |
| DI-66 | PWA and cache | Failed required asset | Correct version, offline availability and data preserved | Stability failed required asset |
| DI-67 | PWA and cache | Offline backup import | Correct version, offline availability and data preserved | Browser DI-11 |
| DI-68 | PWA and cache | Rollback v6 compatibility | Correct version, offline availability and data preserved | Rollback unit script |
| DI-69 | PWA and cache | Rollback browser cache rehearsal | Correct version, offline availability and data preserved | Stability local 3.2.0 rollback |
| DI-70 | PWA and cache | Android physical test | Correct version, offline availability and data preserved | Manual Android after approved staging |
| DI-71 | CI/CD | 13 workflow scan | Read-only validation or explicitly approved publication only | Release workflow scan |
| DI-72 | CI/CD | No direct push | Read-only validation or explicitly approved publication only | Release workflow scan |
| DI-73 | CI/CD | No write permissions | Read-only validation or explicitly approved publication only | Release workflow scan |
| DI-74 | CI/CD | Artifact SHA name | Read-only validation or explicitly approved publication only | Workflow artifact metadata |
| DI-75 | CI/CD | Production runtime version | Read-only validation or explicitly approved publication only | Release contract |
| DI-76 | CI/CD | Fresh cache revision | Read-only validation or explicitly approved publication only | Cache transition script |
| DI-77 | CI/CD | Preview asset byte parity | Read-only validation or explicitly approved publication only | Verify preview assets |
| DI-78 | CI/CD | Preview-only PR actual artifact | Read-only validation or explicitly approved publication only | Exact staging-only archive mixed-version qualification; public publication still requires approval |
| DI-79 | CI/CD | Public staging hash | Read-only validation or explicitly approved publication only | Public staging after approval |
| DI-80 | CI/CD | Public production hash | Read-only validation or explicitly approved publication only | Public production after approval |

Browser labels DI-* are historical scenario labels in the script, not the acceptance matrix IDs; the evidence column maps them explicitly. B14–B18 are additional browser groups. Evidence is verified only by CI on the exact candidate SHA. Manual/public tests and actual BFCache/close behavior remain separately tracked. The matrix lists cases, not the number of test functions.
