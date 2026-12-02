# Mój Bilans 3.5.0-alpha.6 — BLE Diagnostics

## Goal
Diagnose an Android Chrome scale that connects to MY_SCALE but displays no grams in Settings. Do not change the provisional FFB2 decoder or save meals automatically.

## Five stages
1. Confirm alpha.5 symptoms and identify the observation gap between GATT connection, notifications, and decoded grams.
2. Add in-memory notification diagnostics to the scale session: connection status, received packet count, rejected packet count, last packet HEX, last decoded grams, and error class.
3. Display read-only diagnostics under Settings > Waga kuchenna Bluetooth. No device ID, MAC, persistent packet log, or backend transfer.
4. Test valid, zero, repeated and invalid notifications, offline cache, manual override and production isolation using existing Node and Playwright suites.
5. Prepare a draft PR for CI review; do not merge or publish until explicitly approved.

## Security and privacy
The diagnostic data is kept in memory only, visible to the person using the device. Raw BLE packets may contain undocumented fields, so do not ask users to post public screenshots; use a private channel and avoid unnecessary retention. Existing manual input and production 3.4.1 are unchanged.

## Interpretation
- Connected and packet count stays 0: investigate notifications, characteristic FFB2, and device-specific firmware.
- Packets increase but rejected count increases: inspect frame length/checksum/decoder with consent.
- Packets accepted and grams shown but form unchanged: investigate form auto-fill.
- No GATT connection: investigate permission and service discovery.

## Release gate
CI must pass and exact preview must be verified before staging publication. Real Android/BLE acceptance is required before production. No staging or production deployment is authorized by this PR.
