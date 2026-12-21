# Exiled Exchange 2 (github.com/Kvan7/Exiled-Exchange-2, MIT) 의 영어·한국어 데이터로
# 장비 옵션 문장 짝(영어 → 한국어)과 아이템 이름(영어 → 한국어)을 뽑아 tools/raw/ee2_ko.json 에 저장.
# 쓰는 법: EE2 저장소를 받아 두고  python3 tools/build_ee2.py <EE2>/renderer/public/data  → 그다음 python3 tools/build_dict.py
import json, sys, os
D = sys.argv[1]
def load(f): return [json.loads(l) for l in open(os.path.join(D, f), encoding='utf-8') if l.strip()]
EN = {x['ref']: x for x in load('en/stats.ndjson') if 'ref' in x and 'matchers' in x}
pairs, seen = [], set()
key = lambda m: (bool(m.get('negate')), m.get('value'))
for k in load('ko/stats.ndjson'):
    if 'ref' not in k or 'matchers' not in k or k['ref'] not in EN: continue
    em = EN[k['ref']]['matchers']; km = k['matchers']
    kk = {}
    for m in km: kk.setdefault(key(m), m)
    zs = []
    for i, m in enumerate(em):
        h = kk.get(key(m)) or (km[i] if len(em) == len(km) else None)
        if h: zs.append((m['string'], h['string']))
        elif m.get('value') is not None and (False, None) in kk:  # 영어만 숫자가 박힌 문장(예: …Modifier = 1) → 한국어 기본 문장에 그 숫자를 넣음
            ks = kk[(False, None)]['string']; zs.append((m['string'], ks if '#' in m['string'] else ks.replace('#', str(m['value']), 1)))
    for es, hs in zs:
        es, hs = es.replace('\n ', '\n'), hs.replace('\n ', '\n')
        if es in seen or es == hs or es.count('#') != hs.count('#'): continue
        seen.add(es); pairs.append([es, hs])
items = {}
for i in load('ko/items.ndjson'):
    if i.get('namespace') in ('UNIQUE', 'ITEM') and i.get('refName') and i.get('name') and i['refName'] != i['name']:
        items.setdefault(i['namespace'], {})[i['refName']] = i['name']
json.dump({'_출처': 'Exiled Exchange 2 (MIT) renderer/public/data/{en,ko} — 게임 데이터의 영어·한국어 옵션 문장, 아이템 이름', 'stats': pairs, 'uniques': items.get('UNIQUE', {}), 'bases': items.get('ITEM', {})},
          open('tools/raw/ee2_ko.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('옵션 문장', len(pairs), '고유', len(items.get('UNIQUE', {})), '아이템', len(items.get('ITEM', {})))
