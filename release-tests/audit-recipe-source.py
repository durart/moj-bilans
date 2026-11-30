#!/usr/bin/env python3
"""Read-only intake audit of a pinned external corpus. No external code execution."""
import collections, json, pathlib, urllib.request, unicodedata, math
REVISION="86102603bac07d79b94bc35cba5b50346798cc09"
BASE="https://raw.githubusercontent.com/Rippy1911/open-recipe-corpus/"+REVISION+"/"
def load(name, limit):
    req=urllib.request.Request(BASE+name,headers={"User-Agent":"MojBilansRecipeBook/0.1 (https://github.com/durart/moj-bilans)"})
    with urllib.request.urlopen(req,timeout=40) as response:
        raw=response.read(limit+1)
    if len(raw)>limit: raise ValueError("Source exceeds expected byte budget")
    return raw.decode("utf-8")
def jsonl(name):
    return [json.loads(line) for line in load(name,25_000_000).splitlines() if line.strip()]
records=jsonl("data/recipes.jsonl")
texts=jsonl("data/text/pl.jsonl")
by_id={row["id"]:row for row in texts}
if len(by_id)!=len(texts): raise ValueError("duplicate Polish text IDs")
stats=collections.Counter()
cats=collections.Counter()
units=collections.Counter()
candidates=[]
metric_records=[]
meal_records=[]
names=set()
for row in records:
    text=by_id.get(row["id"])
    if not text: continue
    stats["polish_joined"]+=1
    category=str(row.get("category") or "")
    cats[category]+=1
    ing=row.get("ingredients") or []
    for item in ing:
        units[str(item.get("unit"))]+=1
    time=row.get("time_min") or {}
    prep,cook=time.get("prep"),time.get("cook")
    name=text.get("name")
    provenance=row.get("provenance") or {}
    if not isinstance(name,str) or not name.strip() or not all(provenance.get(k) for k in ("attribution","url","history_url","license","changes")) or provenance.get("license")!="CC-BY-SA-4.0":
        stats["missing_name_or_provenance"]+=1
        continue
    if not isinstance(prep,(int,float)) or not isinstance(cook,(int,float)) or prep<0 or cook<0 or not 1<=prep+cook<=60:
        stats["time_incomplete_or_over_60"]+=1
        continue
    steps=text.get("steps") or []
    ti=text.get("ingredients") or []
    if not 1<=len(steps)<=8 or not 2<=len(ing)<=10 or len(ing)!=len(ti):
        stats["too_complex_or_incomplete"]+=1
        continue
    norm=unicodedata.normalize("NFC",name).casefold().strip()
    if norm in names:
        stats["duplicate_name"]+=1
        continue
    names.add(norm)
    has_metric=all(isinstance(i.get("qty"),(int,float)) and i["qty"]>0 and i.get("unit") in ("g","kg","ml","l") for i in ing)
    if category in ("breakfast", "lunch", "dinner"):
        meal_records.append({"id": row["id"], "source_record": row, "polish_record": text, "review": "pending", "nutrition_review": "pending", "photo_review": "pending"})
    if has_metric:
        stats["fully_metric"]+=1
        metric_records.append({"id": row["id"], "source_record": row, "polish_record": text, "review": "pending", "nutrition_review": "pending", "photo_review": "pending"})
    candidates.append({"id":row["id"],"name":name,"category_source":category,"minutes":prep+cook,
      "ingredient_count":len(ing),"step_count":len(steps),"metric_only":has_metric,
      "source":provenance["url"],"history":provenance["history_url"],"revision":provenance.get("revision"),
      "attribution":provenance["attribution"],"license":provenance["license"],"changes":provenance["changes"],
      "review":"pending; not a runtime recipe"})
stats["mechanically_screened"]=len(candidates)
out=pathlib.Path("recipe-source-audit");out.mkdir(exist_ok=True)
report={"revision":REVISION,"source":"https://github.com/Rippy1911/open-recipe-corpus","license":"CC BY-SA 4.0","counts":dict(stats),"category_counts":dict(cats),"units":dict(units)}
(out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
(out/"candidate-index.json").write_text(json.dumps(candidates,ensure_ascii=False,indent=2))
print("SOURCE_AUDIT "+json.dumps(report,ensure_ascii=False))
print("SOURCE_SAMPLE "+json.dumps(candidates[:3],ensure_ascii=False))

# Preserve original records and provenance; never promote automatically.
if len(metric_records) != 44 or len({r["id"] for r in metric_records}) != 44:
    raise ValueError("Pinned metric candidate count or uniqueness changed")
for entry in metric_records:
    for ingredient in entry["source_record"]["ingredients"]:
        qty = ingredient["qty"]
        if isinstance(qty, bool) or not math.isfinite(qty) or qty <= 0:
            raise ValueError("Invalid metric quantity")
(out/"metric-records.json").write_text(json.dumps(metric_records, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
print("METRIC_EXPORT_VALIDATED " + str(len(metric_records)))

if len(meal_records) != 372 or len({r["id"] for r in meal_records}) != 372:
    raise ValueError("Pinned meal candidate count or uniqueness changed")
meal_records.sort(key=lambda r: ({"breakfast": 0, "lunch": 1, "dinner": 2}[r["source_record"]["category"]], r["id"]))
(out/"meal-records.json").write_text(json.dumps(meal_records, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
print("MEAL_EXPORT_VALIDATED " + str(len(meal_records)))
