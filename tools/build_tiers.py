# 옵션 티어표: RePoE(PoE2) data/mods.json(게임 옵션 티어·필요 레벨·붙는 태그) + base_items.json(베이스 태그)
#   + EE2 en/stats.ndjson(게임 스탯 id → 거래소 스탯 번호)  →  tiers.json
# 쓰는 법: python3 tools/build_tiers.py <poe2>/data <EE2>/renderer/public/data/en
# 형식: { w: [붙는 태그 목록([[태그,가중치],..])], t: [베이스 태그 목록], b: {베이스 영어 이름: t 번호},
#         s: { 'stat_N': [[최소, 최대, 필요 레벨, w 번호, (1=범위 옵션)], ...] } }  (일반 옵션 접두·접미만, 두 수치 '# ~ #' 옵션은 평균)
import json, sys, re
P, E = sys.argv[1], sys.argv[2]
M = json.load(open(P + '/mods.json')); B = json.load(open(P + '/base_items.json'))
g2t, ref2t = {}, {}
def ee2rows():
    for ln in open(E + '/stats.ndjson', encoding='utf8'):
        o = json.loads(ln)
        if 'resolve' in o: yield from o.get('stats', [])  # 장비 종류별로 갈리는 문장(무기/그 밖)
        else: yield o
for o in ee2rows():
    ids = (o.get('trade') or {}).get('ids') or {}
    ex = [x.split('.', 1)[1] for x in ids.get('explicit', [])]
    if not ex: continue
    if o.get('id'): g2t.setdefault(o['id'], set()).update(ex)
    ref2t[o['ref'].lower()] = ex
W, Wi, S, H = [], {}, {}, {}
HY = {}  # 두 스탯이 한 옵션인 '혼합 옵션'(예: 물리 피해 % + 정확도): 'A|B' → [[A최소,A최대,B최소,B최대,필요 레벨,w 번호]]
def widx(sw):
    k = json.dumps(sw)
    if k not in Wi: Wi[k] = len(W); W.append(sw)
    return Wi[k]
PAIR = re.compile(r'^(local_|attack_|spell_)?minimum_added_(physical|fire|cold|lightning|chaos)_damage$')
EL = {'physical': 'Physical', 'fire': 'Fire', 'cold': 'Cold', 'lightning': 'Lightning', 'chaos': 'Chaos'}
for k, m in M.items():
    if m.get('domain') != 'item' or m.get('generation_type') not in ('prefix', 'suffix'): continue
    sw = [[x['tag'], x['weight']] for x in m.get('spawn_weights', [])]
    if not any(w > 0 for _, w in sw): continue
    st = m['stats']; tids = None; lo = hi = None
    if len(st) == 1:
        tids = g2t.get(st[0]['id']); lo, hi = st[0]['min'], st[0]['max']
        dv = 100 if st[0]['id'].endswith('permyriad') else 10 if st[0]['id'].endswith('permille') else 1  # 문장은 % 단위
        lo, hi = lo / dv, hi / dv
    elif len(st) == 2 and PAIR.match(st[0]['id']) and st[1]['id'] == st[0]['id'].replace('minimum', 'maximum'):
        loc, el = PAIR.match(st[0]['id']).groups()
        ref = ('adds # to # %s damage' % el) + {'local_': '', 'attack_': ' to attacks', 'spell_': ' to spells', None: ''}[loc]
        tids = ref2t.get(ref); lo, hi = (st[0]['min'] + st[1]['min']) / 2, (st[0]['max'] + st[1]['max']) / 2
    if len(st) == 2 and not PAIR.match(st[0]['id']):
        dv = lambda i: 100 if i.endswith('permyriad') else 10 if i.endswith('permille') else 1
        for ta in g2t.get(st[0]['id'], ()):
            for tb in g2t.get(st[1]['id'], ()):
                HY.setdefault(ta + '|' + tb, []).append([st[0]['min'] / dv(st[0]['id']), st[0]['max'] / dv(st[0]['id']), st[1]['min'] / dv(st[1]['id']), st[1]['max'] / dv(st[1]['id']), m.get('required_level', 1), widx(sw)])
    if not tids:
        if len(st) >= 2:  # 섞인 옵션(예: 방어도% + 생명력): 단독 옵션이 없는 스탯용으로 따로 모아 둠
            for x in st:
                for t in g2t.get(x['id'], ()): H.setdefault(t, []).append([x['min'], x['max'], m.get('required_level', 1), widx(sw)])
        continue
    row = [lo, hi, m.get('required_level', 1), widx(sw)] + ([1] if len(st) == 2 else [])  # 끝의 1 = '# ~ #' 범위 옵션(검색은 티어 중간값)
    for t in tids: S.setdefault(t, []).append(row)
for t, rows in H.items():
    if t not in S: S[t] = rows
for t in S:
    u = {json.dumps(r): r for r in S[t]}; S[t] = sorted(u.values(), key=lambda r: (r[3], r[0]))
T, Ti, Bm = [], {}, {}
for b in B.values():
    if b.get('domain') != 'item' or b.get('release_state') != 'released': continue
    k = json.dumps(sorted(b['tags']))
    if k not in Ti: Ti[k] = len(T); T.append(sorted(b['tags']))
    Bm[b['name']] = Ti[k]
# 매물 옵션 문장 → 스탯 번호 (거래소가 티어를 안 줄 때 문장으로 찾음): EE2 ko·en 문장, 숫자는 #, '+' 뺌
NUM = re.compile(r'[+-]?\d+(?:\.\d+)?')
def norm(t): return re.sub(r'\s+', ' ', NUM.sub('#', t).replace('+#', '#')).strip()
K = {}
for lang in ('ko', 'en'):
    for ln in open(E.rstrip('/').rsplit('/', 1)[0] + '/' + lang + '/stats.ndjson', encoding='utf8'):
        o = json.loads(ln)
        for x in (o.get('stats', []) if 'resolve' in o else [o]):
            ex = [i.split('.', 1)[1] for i in ((x.get('trade') or {}).get('ids') or {}).get('explicit', []) if i.split('.', 1)[1] in S]
            if not ex: continue
            for m in x.get('matchers', []):
                k = norm(m.get('string', ''))
                if k:
                    L = K.setdefault(k, [])
                    for e in ex:
                        if e not in L: L.append(e)
for k in HY:
    u = {json.dumps(r): r for r in HY[k]}; HY[k] = sorted(u.values(), key=lambda r: (r[5], r[0]))
json.dump({'w': W, 't': T, 'b': Bm, 's': S, 'k': K, 'h': HY}, open('tiers.json', 'w'), separators=(',', ':'))
miss = sorted({x['id'] for m in M.values() if m.get('domain') == 'item' and m.get('generation_type') in ('prefix', 'suffix') for x in m['stats'] if x['id'] not in g2t})
print('티어표에 못 넣은 게임 스탯', len(miss), miss[:40])
print('혼합 옵션', len(HY)); print('스탯', len(S), '붙는 태그', len(W), '베이스', len(Bm))
