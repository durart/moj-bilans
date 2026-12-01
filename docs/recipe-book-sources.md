# Sources and rights

- Original pilot recipe wording authored for this project; no third-party recipe text copied. Editorial review pending.
- Nutrition: existing BASIC_FOODS, explicitly approximate; USDA FoodData Central data is CC0 (https://fdc.nal.usda.gov/api-guide/), but existing local profiles are not all individually verified FDC records.
- MyPlate archive: https://myplate.food/partners — distinguish original federal works from archive enhancements and third-party material. Not imported.
- Wikimedia Commons: https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia — per-file license, author, source, changes and share-alike requirements. Not imported.
- No external image files downloaded, no rights verification claimed for individual photos. Release gate: 1000 distinct reviewed Polish recipes and 1000 corresponding verified local images. No placeholders count.

## Delivered image assets
- `assets/recipes/banana-oats.webp`: Shisma, CC BY 4.0, https://commons.wikimedia.org/wiki/File:Banana_oatmeal.jpg; resized and converted, illustrative. SHA-256 df95b009a27fcd081bf6aaa0461fccc4ae15e548cf70834b1360c712a319fc0e.
- `assets/recipes/caprese.webp`: Popo le Chien, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Caprese_Salad.jpg; resized and converted, illustrative; derivative photo distributed under CC BY-SA 4.0. SHA-256 64a2bbcfbe6c5183de8255c231b8bf2897a64fcaf2d94a5f5ec1da44e5d61aef.
- Third candidate not delivered; Wikimedia thumbnail request returned 400. No full media release.

## Additional source intake
Open Recipe Corpus (https://github.com/Rippy1911/open-recipe-corpus), pinned 86102603bac07d79b94bc35cba5b50346798cc09; manifest reports 3013 Polish records, 75 illustrated recipes. Data CC BY-SA 4.0 per LICENSE-DATA.md and ATTRIBUTION.md; each source credit, revision/history, changes and share-alike must remain. AI illustration CC0 separately, not photography. Read-only audit of raw data, no external code execution. Source entries are not yet imported into runtime; source counts are not delivered recipe counts.

Audit evidence: `docs/recipe-book-source-audit.json` and workflow 46500586570, source artifact `recipe-source-audit`. All 747 are prospective candidates across all categories, not qualified recipes. Only 44 use positive numeric g/kg/ml/l for every ingredient. A large editorial/measure conversion, nutrition mapping, category review and photo matching step is required. No fabricated measures.

## Current release correction (3.4.0 text-only)
The above media requirements and delivered image entries describe historical pilot work, not current runtime. PR #41 removed images and photo metadata; current release requires 1000 editorially reviewed text recipes, not images. Nutrition remains estimated, without cooking trials.
