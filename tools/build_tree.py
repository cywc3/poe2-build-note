# poe.ninja 패시브 트리 데이터(tools/raw/ko.json 의 tree)로 앱용 tree.json 을 만듦.
# 노드 위치·연결·종류 + 한글판 노드 이름·스탯 문장. 저장소 루트에서 실행: python3 tools/build_tree.py
import json, math, re, sys
K = json.load(open('tools/raw/ko.json'))
T = K['tree']
ko = {}
for v in K['ko'].values():
    for k, x in v.items():
        if isinstance(x, dict): ko.setdefault(k, {}).update(x)
NODE = ko['nodes']; ST = ko['stats']
R = T['constants']['orbitRadii']; SPO = T['constants']['skillsPerOrbit']
G = T['groups']; N = T['nodes']
def disp(t): return re.sub(r'\[([^\]|]+)\|([^\]]+)\]', r'\2', re.sub(r'\[([^\]|]+)\]', r'\1', t))
def fmt_stat(sid, v):
    vs = ST.get(sid)
    if not vs: return None
    def ok(r):
        if not r: return True
        part = r.split()[0]
        if part.startswith('!'):
            try: return v != float(part[1:])
            except ValueError: return True
        lo, hi = (part.split('|') + ['#'])[:2]
        try: return (lo == '#' or v >= float(lo)) and (hi == '#' or v <= float(hi))
        except ValueError: return True
    c = next((x for x in vs if ok(x.get('r'))), vs[0])
    val = v
    for e in (c.get('e') or '').split(','):
        e = e.strip()
        if e.startswith('negate'): val = -val
        elif e.startswith('divide_by_one_hundred'): val = val / 100
        elif e.startswith('milliseconds_to_seconds'): val = val / 1000
        elif e.startswith('per_minute_to_per_second'): val = val / 60
        elif e.startswith('deciseconds_to_seconds'): val = val / 10
    sv = ('%g' % round(val, 2))
    def rep(m):
        f = m.group(2) or ''
        return ('+' + sv if '+d' in f and not sv.startswith('-') else sv)
    return disp(re.sub(r'\{(\d+)(?::([^}]*))?\}', rep, c['t'])).replace('{}', sv)
def pos(n):
    g = G[n['group']]; o = n['orbit']; r = R[o]
    a = 2 * math.pi * n['orbitIndex'] / SPO[o]
    return g['x'] + r * math.sin(a), g['y'] - r * math.cos(a)
out_nodes = {}; miss = 0
for nid, n in N.items():
    if n.get('ascendancyName') or n['group'] not in G: continue
    x, y = pos(n)
    name = n['name']; stats = n.get('stats', [])
    t = 2 if n.get('isKeystone') else 1 if n.get('isNotable') else 3 if n.get('isJewelSocket') else 0
    lines = []
    for s in stats:
        f = fmt_stat(s['id'], s.get('v', 0))
        if f: lines.append(f)
        else: miss += 1
    entry = [round(x), round(y), t, NODE.get(name, name), '\n'.join(lines)]
    # 직업마다 이름·효과가 바뀌는 시작 지역 노드: 6번째 칸에 { 직업: [이름, 효과] }
    ovs = {}
    for cls, ov in (n.get('overrides') or {}).items():
        on = ov.get('name', name); ol = []
        for s2 in ov.get('stats', stats):
            f = fmt_stat(s2['id'], s2.get('v', 0))
            if f: ol.append(f)
        ovs[cls] = [NODE.get(on, on), '\n'.join(ol)]
    if ovs: entry.append(ovs)
    out_nodes[nid] = entry
edges = []
for nid, n in N.items():
    if nid not in out_nodes: continue
    for j, o in enumerate(n.get('out', [])):
        if o not in out_nodes: continue
        eo = (n.get('edgeOrbits') or [])[j] if j < len(n.get('edgeOrbits') or []) else 0
        m = N[o]
        if not eo and n['group'] == m['group'] and n['orbit'] == m['orbit'] and n['orbit'] > 0:
            edges.append([nid, o, 0, n['group']])  # 같은 그룹·같은 궤도: 그룹 중심을 도는 곡선 (게임과 같은 모양)
        else:
            edges.append([nid, o, eo])  # eo: 0 직선, ±k 반지름 R[k] 곡선(부호=방향)
starts = {c['name']: c.get('startingNode') for c in T['classes']}
json.dump({'nodes': out_nodes, 'edges': edges, 'groups': {k: [round(g['x']), round(g['y'])] for k, g in G.items()},
           'radii': R, 'starts': starts},
          open('tree.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('nodes', len(out_nodes), 'edges', len(edges), 'stat miss', miss)
