# Smart Barcode 3.2.0

## Design

Reuse the existing EAN field and scoped diary repository. Lookup order: own products, packaged local catalog, downloaded local catalog, OFF. On missing or unavailable online data, offer a manual form with the code retained. Manual scan uses the existing camera with a cancellable session. Only the unresolved barcode may be sent to OFF for lookup; no private product names, nutrients or diary records are sent. Starting a new scan invalidates any earlier lookup. The barcode remains a string, including leading zeroes. The existing accepted 8–14 digit format is retained; no new checksum requirement is imposed on legacy codes.

Own products can be saved without adding a meal or edited from the product list. Exact code collisions are blocked; distinct codes with the same name are retained. The capacity follows the existing backup limit of 5000 and never evicts older products. Existing duplicate codes are preserved on restore and flagged on lookup for manual resolution. History is not rewritten. Existing favorite and portion associations are copied when a code is assigned or changed.

## Data and rollback

No schema or storage namespace changes. Backup format 6 continues to preserve EAN strings. Export a JSON backup before rollback; old releases can read the field but may not search own products by code and may enforce a smaller own-product limit when adding a product. Rollback must preserve diary data, and must use a fresh service-worker cache revision. The isolated preview is built by build-staging.mjs; no publication is authorized by this branch.

## Acceptance

Automated domain, mobile browser, offline, backup, production sentinel and existing regression checks. Physical Android camera permission and device scanning remain manual acceptance criteria.
