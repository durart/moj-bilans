import csv, json, re, sys, zipfile
from pathlib import Path

# Explicit candidate descriptions; no automatic acceptance of ambiguous matches.
queries = """eggplant|Eggplant, raw
garlic|Garlic, raw
carrot-boiled|Carrots, cooked, boiled, drained, without salt
cabbage-savoy|Cabbage, savoy, raw
cabbage-napa|Cabbage, chinese (pe-tsai), raw
bok-choy|Cabbage, chinese (pak-choi), raw
lettuce-butterhead|Lettuce, butterhead (includes boston and bibb types), raw
lambs-lettuce|Cornsalad, raw
endive|Endive, raw
chicory|Chicory, witloof, raw
watercress|Watercress, raw
daikon|Radishes, oriental, raw
rutabaga|Rutabagas, raw
horseradish|Horseradish, prepared
ginger|Ginger root, raw
dill|Dill weed, fresh
basil|Basil, fresh
coriander-leaf|Coriander (cilantro) leaves, raw
mint|Spearmint, fresh
shallot|Shallots, raw
okra|Okra, raw
artichoke|Artichokes, (globe or french), raw
chard|Chard, swiss, raw
beet-greens|Beet greens, raw
bamboo-shoots|Bamboo shoots, raw
mung-sprouts|Mung beans, mature seeds, sprouted, raw
alfalfa-sprouts|Alfalfa seeds, sprouted, raw
snow-peas|Peas, edible-podded, raw
fava-boiled|Broadbeans, immature seeds, cooked, boiled, drained, without salt
edamame|Edamame, frozen, prepared
spinach-boiled|Spinach, cooked, boiled, drained, without salt
asparagus-boiled|Asparagus, cooked, boiled, drained
brussels-boiled|Brussels sprouts, cooked, boiled, drained, without salt
cabbage-boiled|Cabbage, cooked, boiled, drained, without salt
green-beans-boiled|Beans, snap, green, cooked, boiled, drained, without salt
peas-boiled|Peas, green, cooked, boiled, drained, without salt
pumpkin-boiled|Pumpkin, cooked, boiled, drained, without salt
zucchini-boiled|Squash, summer, zucchini, includes skin, cooked, boiled, drained, without salt
eggplant-boiled|Eggplant, cooked, boiled, drained, without salt
leek-boiled|Leeks, (bulb and lower leaf-portion), cooked, boiled, drained, without salt
onion-boiled|Onions, cooked, boiled, drained, without salt
mushroom-boiled|Mushrooms, white, cooked, boiled, drained, without salt
shiitake|Mushrooms, shiitake, raw
enoki|Mushrooms, enoki, raw
chanterelle|Mushrooms, chanterelle, raw
cucumber-pickled|Pickles, cucumber, sour
corn-canned|Corn, sweet, yellow, canned, whole kernel, drained solids
peas-canned|Peas, green (includes baby and lesuer types), canned, drained solids, unprepared
tomato-canned|Tomatoes, red, ripe, canned, packed in tomato juice, no salt added
broccoli-frozen|Broccoli, frozen, chopped, unprepared
spinach-frozen|Spinach, frozen, chopped or leaf, unprepared (Includes foods for USDA's Food Distribution Program)"""
mapping = dict(line.split('|',1) for line in queries.splitlines())
assert len(mapping)==51
records = {}
for line in Path('owoce-warzywa.mjs').read_text().splitlines():
    if line.strip().startswith('{"id":"veg:'):
        row=json.loads(line.strip().rstrip(','))
        records[row['id'][4:]]=row
assert set(mapping)<=set(records)
with zipfile.ZipFile(sys.argv[1]) as archive:
    def read(name):
        paths=[p for p in archive.namelist() if p.endswith('/'+name) or p==name]
        assert len(paths)==1, paths
        import io
        return csv.DictReader(io.TextIOWrapper(archive.open(paths[0]),encoding='utf-8-sig'))
    foods={r['fdc_id']:r['description'] for r in read('food.csv')}
    candidates={key:[fid for fid,desc in foods.items() if desc.casefold()==query.casefold()] for key,query in mapping.items()}
    wanted={fid for ids in candidates.values() for fid in ids}
    values={fid:{} for fid in wanted}
    for r in read('food_nutrient.csv'):
        if r['fdc_id'] in wanted and r['nutrient_id'] in {'1008','1003','1004','1005','1079'} and r['amount']:
            values[r['fdc_id']][r['nutrient_id']]=float(r['amount'])
report=[]
for key in mapping:
    if not candidates[key] or key in {'lambs-lettuce','chicory','horseradish','cucumber-pickled','tomato-canned','mint'}:
        terms={'fava-boiled':'broadbeans','corn-canned':'corn, sweet','peas-canned':'peas, green','broccoli-frozen':'broccoli, frozen','spinach-frozen':'spinach, frozen','lambs-lettuce':'cornsalad','chicory':'chicory','horseradish':'horseradish','cucumber-pickled':'pickles, cucumber','tomato-canned':'tomatoes, red','mint':'mint'}
        print('REVIEW',key,json.dumps([(fid,d) for fid,d in foods.items() if terms[key] in d.casefold()]))
for key,query in mapping.items():
    row=records[key]
    item={'id':row['id'],'name':row['name'],'query':query,'current':{k:row[k] for k in ('kcal','protein','fat','carbs','fiber')},'candidates':[]}
    for fid in candidates[key]:
        v=values[fid]
        candidate={'fdc_id':fid,'description':foods[fid],'nutrients':v}
        if all(n in v for n in ('1008','1003','1004','1005','1079')):
            ref=dict(kcal=v['1008'],protein=v['1003'],fat=v['1004'],carbs=max(0,v['1005']-v['1079']),fiber=v['1079'])
            candidate['reference']=ref
            candidate['delta']={k:round(row[k]-ref[k],3) for k in ref}
        item['candidates'].append(candidate)
    report.append(item)
Path('usda-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
for item in report:
    print(json.dumps(item,ensure_ascii=False))
print('Exact description candidates:',sum(len(x['candidates'])==1 for x in report),'of',len(report))
