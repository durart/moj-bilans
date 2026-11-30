# Data Integrity & Safety — acceptance matrix
80 planned scenarios. Coverage must be established by actual CI and later physical/public acceptance; this file is not a result report.

| ID | Area | Scenario | Expected result |
|---|---|---|---|
| DI-01 | Concurrent write | Two same-origin writers | No silent overwrite; conflict is blocked or isolation preserved |
| DI-02 | Concurrent write | Stale second tab | No silent overwrite; conflict is blocked or isolation preserved |
| DI-03 | Concurrent write | Separate preview lock | No silent overwrite; conflict is blocked or isolation preserved |
| DI-04 | Concurrent write | Writer handover | No silent overwrite; conflict is blocked or isolation preserved |
| DI-05 | Concurrent write | No Web Locks | No silent overwrite; conflict is blocked or isolation preserved |
| DI-06 | Concurrent write | External legacy mutation | No silent overwrite; conflict is blocked or isolation preserved |
| DI-07 | Concurrent write | Storage event notice | No silent overwrite; conflict is blocked or isolation preserved |
| DI-08 | Concurrent write | Initial lock unavailable | No silent overwrite; conflict is blocked or isolation preserved |
| DI-09 | Concurrent write | Release on pagehide | No silent overwrite; conflict is blocked or isolation preserved |
| DI-10 | Concurrent write | Acquire on BFCache restore | No silent overwrite; conflict is blocked or isolation preserved |
| DI-11 | Concurrent write | Denied lock request | No silent overwrite; conflict is blocked or isolation preserved |
| DI-12 | Concurrent write | Two write requests in same tab | No silent overwrite; conflict is blocked or isolation preserved |
| DI-13 | Concurrent write | Import while normal mutation | No silent overwrite; conflict is blocked or isolation preserved |
| DI-14 | Concurrent write | Normal mutation while restore | No silent overwrite; conflict is blocked or isolation preserved |
| DI-15 | Concurrent write | Parallel import | No silent overwrite; conflict is blocked or isolation preserved |
| DI-16 | Concurrent write | Close during checkpoint | No silent overwrite; conflict is blocked or isolation preserved |
| DI-17 | Validation | Valid v6 snapshot | Valid accepted, invalid rejected without mutation |
| DI-18 | Validation | Legacy missing version | Valid accepted, invalid rejected without mutation |
| DI-19 | Validation | Malformed date | Valid accepted, invalid rejected without mutation |
| DI-20 | Validation | Negative nutrient | Valid accepted, invalid rejected without mutation |
| DI-21 | Validation | Duplicate entry ID | Valid accepted, invalid rejected without mutation |
| DI-22 | Validation | Bad recipe | Valid accepted, invalid rejected without mutation |
| DI-23 | Validation | Invalid weight | Valid accepted, invalid rejected without mutation |
| DI-24 | Validation | Invalid water | Valid accepted, invalid rejected without mutation |
| DI-25 | Validation | Invalid measurement | Valid accepted, invalid rejected without mutation |
| DI-26 | Validation | Invalid favorite | Valid accepted, invalid rejected without mutation |
| DI-27 | Validation | Invalid goal | Valid accepted, invalid rejected without mutation |
| DI-28 | Validation | Invalid portion | Valid accepted, invalid rejected without mutation |
| DI-29 | Validation | 501 favorite products | Valid accepted, invalid rejected without mutation |
| DI-30 | Validation | Numeric EAN | Valid accepted, invalid rejected without mutation |
| DI-31 | Validation | Overlong EAN | Valid accepted, invalid rejected without mutation |
| DI-32 | Validation | Byte limit | Valid accepted, invalid rejected without mutation |
| DI-33 | Recovery | Cancel import | No replacement without verified checkpoint; preserve data |
| DI-34 | Recovery | Bad JSON | No replacement without verified checkpoint; preserve data |
| DI-35 | Recovery | Malformed collection | No replacement without verified checkpoint; preserve data |
| DI-36 | Recovery | Checkpoint failure | No replacement without verified checkpoint; preserve data |
| DI-37 | Recovery | Readback mismatch | No replacement without verified checkpoint; preserve data |
| DI-38 | Recovery | Exact raw checkpoint | No replacement without verified checkpoint; preserve data |
| DI-39 | Recovery | Checkpoint unique ID | No replacement without verified checkpoint; preserve data |
| DI-40 | Recovery | Checkpoint survives daily rotation | No replacement without verified checkpoint; preserve data |
| DI-41 | Recovery | Final write quota failure | No replacement without verified checkpoint; preserve data |
| DI-42 | Recovery | Successful retry | No replacement without verified checkpoint; preserve data |
| DI-43 | Recovery | Export all collections | No replacement without verified checkpoint; preserve data |
| DI-44 | Recovery | Legacy missing energy | No replacement without verified checkpoint; preserve data |
| DI-45 | Recovery | Preserve leading zero | No replacement without verified checkpoint; preserve data |
| DI-46 | Recovery | Restore local checkpoint | No replacement without verified checkpoint; preserve data |
| DI-47 | Recovery | Corrupt startup rescue | No replacement without verified checkpoint; preserve data |
| DI-48 | Recovery | Empty startup | No replacement without verified checkpoint; preserve data |
| DI-49 | Recovery | External mutation during checkpoint | No replacement without verified checkpoint; preserve data |
| DI-50 | Recovery | No automatic deletion | No replacement without verified checkpoint; preserve data |
| DI-51 | Storage failures | Quota meal | Explicit error, no false success or silent loss |
| DI-52 | Storage failures | Quota water | Explicit error, no false success or silent loss |
| DI-53 | Storage failures | Quota goals | Explicit error, no false success or silent loss |
| DI-54 | Storage failures | Quota entry edit | Explicit error, no false success or silent loss |
| DI-55 | Storage failures | Quota restore | Explicit error, no false success or silent loss |
| DI-56 | Storage failures | Read denied | Explicit error, no false success or silent loss |
| DI-57 | Storage failures | Readback mismatch | Explicit error, no false success or silent loss |
| DI-58 | Storage failures | Corrupt raw JSON | Explicit error, no false success or silent loss |
| DI-59 | Storage failures | Invalid stored collection | Explicit error, no false success or silent loss |
| DI-60 | Storage failures | Large valid fixture | Explicit error, no false success or silent loss |
| DI-61 | PWA and cache | Offline reopen | Correct version, offline availability and data preserved |
| DI-62 | PWA and cache | Offline save | Correct version, offline availability and data preserved |
| DI-63 | PWA and cache | Offline barcode | Correct version, offline availability and data preserved |
| DI-64 | PWA and cache | Two independent cache scopes | Correct version, offline availability and data preserved |
| DI-65 | PWA and cache | Update with user consent | Correct version, offline availability and data preserved |
| DI-66 | PWA and cache | Failed required asset | Correct version, offline availability and data preserved |
| DI-67 | PWA and cache | Offline backup import | Correct version, offline availability and data preserved |
| DI-68 | PWA and cache | Rollback v6 compatibility | Correct version, offline availability and data preserved |
| DI-69 | PWA and cache | Rollback browser cache rehearsal | Correct version, offline availability and data preserved |
| DI-70 | PWA and cache | Android physical test | Correct version, offline availability and data preserved |
| DI-71 | CI/CD | 13 workflow scan | Read-only validation or explicitly approved publication only |
| DI-72 | CI/CD | No direct push | Read-only validation or explicitly approved publication only |
| DI-73 | CI/CD | No write permissions | Read-only validation or explicitly approved publication only |
| DI-74 | CI/CD | Artifact SHA name | Read-only validation or explicitly approved publication only |
| DI-75 | CI/CD | Production runtime version | Read-only validation or explicitly approved publication only |
| DI-76 | CI/CD | Fresh cache revision | Read-only validation or explicitly approved publication only |
| DI-77 | CI/CD | Preview asset byte parity | Read-only validation or explicitly approved publication only |
| DI-78 | CI/CD | Preview-only PR actual artifact | Read-only validation or explicitly approved publication only |
| DI-79 | CI/CD | Public staging hash | Read-only validation or explicitly approved publication only |
| DI-80 | CI/CD | Public production hash | Read-only validation or explicitly approved publication only |
