# Recipe Book 3.4.0 — roadmap 2.3
Baseline current main cf277f12731991629066ea32cce9c441468cf74a; production runtime 3.3.0, preview has superseded assistant. Previous candidate 73cb6a2155490b6110b8418414c2460075f2a19e retained in commit history. Reuse PR #41 and integrate main as a second parent; no force push, no merge to main, no publication.
## HLD
Existing navigation -> separate Recipes page -> read-only catalog + local images -> existing recipe arithmetic -> explicit portion confirmation -> existing guarded diary mutation. Own recipe editor and diary schema remain unchanged. No assistant, ingredient ranking, allergens filter, external runtime AI, or Smart Fridge.
## LLD stage 1
Root starts from current main tree, selectively carries v7 import validation, future-confirmation repair and recipe-editor quality improvements from prior candidate. Keep current preview tree byte-identical until separate approval. Restore baseline Nutrition Context; retain optional recipe provenance. Remove obsolete assistant files and assistant-specific tests from candidate by rebuilding from verified main (history preserved).
## ADR
01 local-first; 02 use existing navigation and recipe arithmetic; 03 separate immutable catalog from user recipes and backup; 04 guarded write with explicit portion; 05 no new schema; 06 exactly three filters; 07 source and photo rights per record; 08 no placeholder images counted; 09 lazy images and optional offline pack; 10 no release below 1000 reviewed distinct recipes + 1000 corresponding verified images; 11 reuse current PR; 12 exact 3.3 rollback.
## Release gates
90% overall AND 100% safety AND 1000 reviewed recipes and 1000 verified corresponding photos. Staging and production approvals separate. No synthetic duplicates or invented licenses.

## Stage 2 pilot
30 independently authored Polish drafts (10 breakfast, 12 lunch, 8 dinner), 25 easy and 5 medium (counts checked by tests rather than assumed). Uses existing stable ingredient IDs and existing orientative values, no copied external recipe text. Recipe times, estimated yield and culinary suitability require editorial review; photos are null and not counted. Direct HTTP access to external files unavailable in this environment (DNS). Do not publish this partial catalog.

## Stage 3 — media rights register
Three individual Wikimedia Commons source pages reviewed for author, license and depicted dish description; no files downloaded. Candidate register is separate from runtime catalog; none qualifies as a verified local image. Rights must be rechecked at acquisition, record SHA-256, attribution, modification (resize/format) and local path. For CC BY-SA retain compatible license on modified image, not blanket license for application. Download, decode, inspect visual fit, then admit. No hotlinks or placeholder counted. Optional offline pack must be versioned and environment-scoped; not yet implemented.

## Stage 4 LLD
Dedicated `page-recipes` and six-item bottom nav. Three AND-combined filters with stable categories, minute limits and difficulty; paginated 24 cards. Detail uses original instructions and local ingredient IDs, portions 0.5–4, selected day and meal, explicit confirm. `domain/recipe-book.mjs` validates records, resolves existing BASIC_FOODS, delegates nutrition to existing recipe domain. `addCatalogPortion` resolves fresh catalog ID, uses existing guarded diary mutation, stores a self-contained normal entry with estimated provenance and catalog ID, no catalog in private backup. No external runtime fetch or recommendation module. Pilot UI explicitly labels incomplete catalog and missing photographs. Core assets cached; full image implementation and release gate remain pending.
