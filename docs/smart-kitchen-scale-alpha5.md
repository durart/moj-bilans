# Smart Kitchen Scale 3.5.0-alpha.5 — Remembered Scale & Auto Weight

## Scope and baseline
Baseline: main merge commit d3462183731b62fcafe0a5b58a4bd75db1a50e21. Production application 3.4.1 unchanged. Only preview/ and isolated tests may change. Existing alpha.4 BLE decoder, packet checks, and 10-second freshness limit are reused.

## Web Bluetooth capability and limitations
- Initial requestDevice() requires a user gesture and a browser chooser; it cannot be performed automatically.
- Where navigator.bluetooth.getDevices() is implemented, previously authorized devices may be retrieved without showing the chooser. Permissions and browser persistence are controlled by Chrome and may be revoked.
- Reconnection via device.gatt.connect() is best effort while the document is active and visible; a device must be advertising/available. Browser cannot guarantee wake-up detection or background reconnection when the PWA is closed.
- The MY_SCALE stability flag is unknown. We wait 800 ms without a newer valid notification, reject zero and invalid frames, and do not claim hardware-confirmed stability. Manual corrections take priority until the form is reopened.

## Five-stage plan
1. Inspect baseline and browser capability; preserve manual workflow.
2. Extend existing BLE session to accept previously authorized device.
3. Move chooser to Settings, implement getDevices-based reconnect and passive form update; explicit save remains mandatory.
4. Add simulator and Chromium coverage for reconnect, manual override, zero/tare, stale, offline and production storage isolation.
5. Audit, run all CI, prepare exact committed preview artifact; no merge or publication without approval.

## Data and security ADR
- No device name/ID is persisted; Chrome maintains permissions. A preview-specific opt-out boolean is stored in localStorage. Forget attempts device.forget() where supported; otherwise local opt-out prevents reconnect.
- No new backend, cloud transfer, GATT writes, food diary writes, or schema migration.
- A reading updates only the open product quantity input; the user must explicitly submit the product form.
- Production key moj-bilans-v1, preview diary key moj-bilans-preview-v27, and production cache remain independent.
- Close on pagehide, disable reconnection while hidden; throttle attempts to at most one per 15 seconds and poll only every 20 seconds when active.
- Rollback: revert preview/index.html, preview/sw.js, preview/manifest.webmanifest and BLE modules to alpha.4; no user diary migration required.

## Acceptance matrix
- 35 BLE Node tests; exact-preview Chromium verifies fresh auto weight, manual override, no auto save, cache/offline, unchanged production localStorage.
- Browser with no getDevices: manual pairing still works, automatic remembered reconnection unavailable.
- Physical Android: grant once, close/reopen PWA, scale sleep/wake, TARE zero, rapid changes, manual override, background/foreground, Bluetooth off/on, Chrome permission revoked.
- Physical tests are mandatory before any production proposal; not covered by CI.
