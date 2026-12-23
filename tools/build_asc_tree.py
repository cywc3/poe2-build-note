# 전직 노드 지도(asc_tree.json): 전직마다 { n: {노드: [x, y, 종류(0 일반·1 주요·4 시작), 한글 이름, 효과]}, e: [[a, b, eo, 그룹?]], g: {그룹: [x, y]} }
# 원본·계산은 build_tree.py 와 같음 (tools/raw/ko.json 의 tree). 저장소 루트에서 실행: python3 tools/build_asc_tree.py
import json, sys, os
sys.argv = [sys.argv[0]]
src = open(os.path.join(os.path.dirname(__file__), 'build_tree.py')).read()
src = src[:src.index('out_nodes = {}')]  # 함수·데이터만 가져옴
exec(src)
out = {}
for nid, n in N.items():
    a = n.get('ascendancyName')
    if not a or n['group'] not in G: continue
    x, y = pos(n)
    t = 4 if n.get('isAscendancyStart') else 1 if n.get('isNotable') else 0
    lines = [f for f in (fmt_stat(s['id'], s.get('v', 0)) for s in n.get('stats', [])) if f]
    A = out.setdefault(a, {'n': {}, 'e': [], 'g': {}})
    A['n'][nid] = [round(x), round(y), t, NODE.get(n['name'], n['name']), '\n'.join(lines)]
    A['g'][n['group']] = [round(G[n['group']]['x']), round(G[n['group']]['y'])]
for a, A in out.items():
    for nid in A['n']:
        n = N[nid]
        for j, o in enumerate(n.get('out', [])):
            if o not in A['n']: continue
            eo = (n.get('edgeOrbits') or [])[j] if j < len(n.get('edgeOrbits') or []) else 0
            m = N[o]
            if not eo and n['group'] == m['group'] and n['orbit'] == m['orbit'] and n['orbit'] > 0: A['e'].append([nid, o, 0, n['group']])
            else: A['e'].append([nid, o, eo])
json.dump({'asc': out, 'radii': R}, open('asc_tree.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), {a: len(A['n']) for a, A in list(out.items())[:4]}, sum(len(A['n']) for A in out.values()))
