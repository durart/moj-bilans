# Smart Kitchen Scale 3.5.0

## HLD
Optional Web Bluetooth adapter for ALPHA SK-01. Device MY_SCALE, service FFB0, notify FFB2. No writes, backend, persistent device identifiers or schema changes. Existing product form remains authoritative; explicit apply updates productGrams and dispatches its existing input event. No automatic diary submission. Body weight excluded.

## LLD
Pure frame decoder validates length, header, range and candidate additive checksum. Session owns connection, notifications, cancellation and freshness. UI retains last reading for display but disables apply after 10 seconds, disconnect or invalid frame. Simulator injects recorded frames through the same decoder. Close product dialog or page to disconnect. Only positive rounded grams may be applied. Manual input remains available. Preview uses isolated existing storage namespace; cache assets must be versioned and verified.

## ADR-01
Use existing product form and native Web Bluetooth rather than new backend or external app. Unsupported browsers retain manual input. Device protocol is experimental: checksum hypothesis must be tested against captures; stability flag unknown, no claim of stable measurement. Range 5 kg provisional. Explicit user confirmation required.

## Acceptance matrix
Decoder: six captured frames, corrupted checksum, length/header/range, zero. Session: denied permission, disconnect, late callbacks, timeout, reconnect. UI: unsupported browser, manual entry, explicit apply, no automatic save, stale/zero rejected, product switch. Regression: existing diary, backups, cache, offline, storage isolation. Physical: tare, reconnect, offline while open, compare scale and form, save manually. Rollback: revert preview-only change; no data migration. No merge or publication without approval.

Baseline: 8b5375339d99211fd15f3e4a004c18b6cdfe47e0. Standard 1.5 (2026-11-27).
