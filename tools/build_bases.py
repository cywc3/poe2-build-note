# 장비 베이스 수치 표(bases.json): 무기 = ['w', 물리 최소, 물리 최대, 공격 시간(ms), 치명타(1/100 %)], 방어구 = ['a', 방어도, 회피, 에너지 보호막, 막기]
# 원본: RePoE(PoE2) data/base_items.json — github.com/repoe-fork/poe2 (게임 데이터 추출). 쓰는 법: python3 tools/build_bases.py <poe2>/data/base_items.json <EE2>/renderer/public/data/en/items.ndjson
import json, sys
B = json.load(open(sys.argv[1]))
out = {}
for k, v in B.items():
    n = v.get('name'); p = v.get('properties') or {}
    if not n or v.get('release_state') == 'unreleased': continue
    uniq = 'Unique' in k
    if p.get('physical_damage_max') is not None and p.get('attack_time'):
        val = ['w', p.get('physical_damage_min') or 0, p['physical_damage_max'], p['attack_time'], p.get('critical_strike_chance') or 0]
    elif any(p.get(x) for x in ('armour', 'evasion', 'energy_shield')):
        g = lambda x: (p.get(x) or {}).get('max', 0) if isinstance(p.get(x), dict) else (p.get(x) or 0)
        val = ['a', g('armour'), g('evasion'), g('energy_shield'), p.get('block') or 0]
    else: continue
    if n in out and uniq: continue
    out[n] = val
# 고유 아이템 → 베이스 이름 (Exiled Exchange 2 items.ndjson, MIT) — 있으면 두 번째 인자로: <EE2>/renderer/public/data/en/items.ndjson
U = {}
if len(sys.argv) > 2:
    for l in open(sys.argv[2], encoding='utf-8'):
        if not l.strip(): continue
        i = json.loads(l)
        if i.get('namespace') == 'UNIQUE' and (i.get('refName') or i.get('name')) and (i.get('unique') or {}).get('base') in out: U[i.get('refName') or i.get('name') or '?'] = i['unique']['base']
json.dump({'b': out, 'u': U}, open('bases.json', 'w'), separators=(',', ':'))
print('고유→베이스', len(U))
print(len(out))
