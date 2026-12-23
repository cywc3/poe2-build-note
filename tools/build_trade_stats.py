#!/usr/bin/env python3
"""거래소 검색용 옵션 문장 → 거래소 스탯 번호 표 (trade_stats.json).
원본: Exiled Exchange 2 (MIT, github.com/Kvan7/Exiled-Exchange-2) renderer/public/data/en/stats.ndjson
쓰는 법: python3 tools/build_trade_stats.py <EE2>/renderer/public/data/en/stats.ndjson
결과: { "옵션 문장(숫자는 #)": [[장비 종류|null, 스탯 번호, 종류 글자(e 일반·i 고정·d 불경·r 룬), 부정(1)?, 고정값?], ...] }
장비 종류: ARMOUR / WEAPON 등 — 같은 문장이 장비 종류마다 다른 스탯(특정 옵션)이면 종류별로 씀, null = 그 밖."""
import json, sys
src = sys.argv[1]
out = {}
T = {'explicit': 'e', 'implicit': 'i', 'desecrated': 'd', 'rune': 'r'}
def add(st, cls):
    ids = (st.get('trade') or {}).get('ids') or {}
    num = None; kinds = ''
    for k, c in T.items():
        if ids.get(k):
            kinds += c
            num = num or ids[k][0].split('.', 1)[1]
    if not num: return
    for m in st.get('matchers', []):
        row = [cls, num, kinds]
        if m.get('negate') or 'value' in m:
            row.append(1 if m.get('negate') else 0)
            if 'value' in m: row.append(m['value'])
        L = out.setdefault(m['string'], [])
        if not any(r[0] == cls and r[1] == num for r in L): L.append(row)
for line in open(src, encoding='utf-8'):
    d = json.loads(line)
    if 'resolve' in d:
        test = d['resolve'].get('test') or []
        for i, st in enumerate(d['stats']):
            add(st, test[i] if i < len(test) else None)
    else:
        add(d, None)
json.dump(out, open('trade_stats.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), '문장')
