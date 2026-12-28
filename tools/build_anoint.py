"""전조 목걸이 등 'Allocates #'(할당) 패시브 목록 → anoint.json
사용: python3 tools/build_anoint.py <EE2>/renderer/public/data
EE2 stats.ndjson 의 'Allocates #'(거래소 stat_2954116742, 선택지 = 노드 번호) 960개 + tree.json(한글판 이름·효과).
결과: [[노드 번호, 영어 이름, 한글 이름, 효과], ...] (한글 이름순)"""
import json, sys, os
src = sys.argv[1]
def load(lang):
    for l in open(os.path.join(src, lang, 'stats.ndjson'), encoding='utf-8'):
        d = json.loads(l)
        if (d.get('trade') or {}).get('ids', {}).get('explicit') == ['explicit.stat_2954116742']:
            return {m['value']: m['string'] for m in d['matchers']}
en, ko = load('en'), load('ko')
tree = json.load(open('tree.json', encoding='utf-8'))['nodes']
out = []
for v, s in en.items():
    n = tree.get(str(v))
    kn = n[3] if n else (ko.get(v, '').replace('할당 ', '', 1) or s[10:])
    out.append([v, s.replace('Allocates ', '', 1).strip(), kn, (n[4] if n else '')])
out.sort(key=lambda x: x[2])
json.dump(out, open('anoint.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), sum(1 for x in out if x[3]))
