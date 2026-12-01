# Smart Kitchen Scale PoC — 3.5.0-alpha.1

HLD: isolated preview page → user-authorized Web Bluetooth GATT → FFB2 notifications → pure decoder → text-only display. No diary integration, persistence, cloud or commands to scale.

LLD: MY_SCALE filter; optional service FFB0; 20-byte observed frame AC 41 01 00, mass bytes 4–6 big-endian mg, marker A6 at offset 18. Range 0–5000000 mg. Round to grams. Unknown frames rejected; checksum and stability flags not validated. Clear stale reading after 10 s. Disconnect on pagehide.

ADR: read-only experiment, no new service worker or cache namespace. Existing preview worker may control requests; lab is not precached, so first offline load is not supported. No production worker or storage changes. Rollback by reverting lab-only commits after approval.

Test matrix: node --test preview/bluetooth-lab/decoder.test.mjs (16 cases); physical Chrome Android: connect, compare 0/111/435 g or other known display values, change load, tare physically, disconnect/reconnect, deny permission, turn Bluetooth off, check stale readings, verify no diary changes. Test preview and production regression, public asset availability and cache behavior after authorized publication. Do not merge or publish without approval.

Residual risks: unknown checksum/flags, device firmware variants, connection races and browser support require physical validation. Not suitable for automatic meal recording.
