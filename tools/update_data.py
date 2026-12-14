# 공개 페이지에서 빌드 가이드(mobalytics)와 시즌 메타(poe.ninja)를 받아 tools/raw/bundle.json 을 새로 만듦.
# 브라우저가 페이지를 열 때와 같은 경로만 씀:
#   mobalytics: 빌드 페이지 HTML 안의 __PRELOADED_STATE__
#   poe.ninja : 빌드 페이지 HTML 안의 데이터 버전 → 빌드 검색(protobuf) → 이름 사전
# 한쪽이 실패하면 그쪽은 이전 데이터를 그대로 둠. 실행: python3 tools/update_data.py
import base64, datetime, io, json, re, sys, time, urllib.request, html as htmlmod

RAW = 'tools/raw/bundle.json'
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 poe2-build-note',
      'Accept-Language': 'en-US,en;q=0.9'}
BUILDS = [  # 스타터, 엔드게임 (mobalytics 즐겨찾기 기준 인기 가이드)
    'https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide',
    'https://mobalytics.gg/poe-2/builds/fubgun-shadow-endgame-build-guide',
]
MY_CLASS, MY_WEAPON = 'Infiltrator', 'Trap'
CDN = 'https://cdn.mobalytics.gg/assets/poe-2/images/game/'
NOW = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')


def get(url, binary=False, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                b = r.read()
                return b if binary else b.decode('utf-8')
        except Exception as e:
            err = e
            time.sleep(2 + 3 * i)
    raise RuntimeError(f'{url}: {err}')


# ---------------- mobalytics ----------------
def txt(n):
    if not n: return ''
    s = (n.get('text') or '') + ''.join(txt(c) for c in n.get('children') or [])
    return s + ('\n' if n.get('type') in ('paragraph', 'listitem', 'heading') else '')


def ic(u): return u.replace(CDN, '~') if u else u


def mob_build(url):
    h = get(url)
    m = re.search(r'window\.__PRELOADED_STATE__=(\{.*?\});?</script>', h, re.S)
    st = json.loads(m.group(1))
    d = None
    for q in st['poe2State']['apollo']['graphqlV2']['queries']:
        try: D = q['state']['data'][0]['game']['documents']
        except Exception: continue
        x = (D.get('userGeneratedDocumentBySlugifiedName') or D.get('userGeneratedDocumentBySlug') or {}).get('data')
        if x: d = x
    if not d: raise RuntimeError('빌드 데이터 없음: ' + url)
    cv = next((c for c in d['content'] if c['__typename'] == 'NgfDocumentCmWidgetContentVariantsV1'), None)
    titles, descs = {}, {}
    for v in (cv['data']['childrenVariants'] if cv else []):
        titles[v['id']] = re.sub(r'\s+', ' ', v['title']).strip()
        dv = (v.get('description') or {}).get('value')
        descs[v['id']] = txt(dv['root']).strip() if dv else ''
    def item(ci):
        if not ci or not ci.get('commonItem'): return None
        c = ci['commonItem']
        return {'n': c['name'], **({'u': True} if c.get('isUnique') else {}), 'i': ic(c.get('iconURL')),
                'm': [('!' if e.get('mustHave') else '') + e['description'] for e in c.get('explicitDescriptions') or []]}
    def slot(x):
        if not x: return None
        if x.get('commonItem'): return item(x)
        if 'set1' in x or 'set2' in x: return {'set1': item(x.get('set1')), 'set2': item(x.get('set2'))}
        return None
    variants = []
    for v in d['data']['buildVariants']['values']:
        eq = {}
        for k, x in (v.get('equipment') or {}).items():
            if k in ('priorityList', 'chakras'): continue
            s = slot(x)
            if s: eq[k] = s
        gems = []
        for g in (v.get('skillGems') or {}).get('gems') or []:
            a = g.get('activeSkill') or {}
            e = {'slug': a.get('gemSlug'), 'n': a.get('name'), 'i': ic(a.get('gemIconURL')), 'si': ic(a.get('iconURL')),
                 'sup': [[s['gemSlug'], ic(s.get('iconURL'))] for s in g.get('subSkills') or []]}
            if g.get('weaponSet'): e['ws'] = g['weaponSet']
            gems.append(e)
        tree = {}
        for k, t in (v.get('passiveTree') or {}).items():
            if isinstance(t, dict) and t.get('selectedSlugs') is not None:
                tree[k] = {'nodes': [int(str(s).replace('node-', '')) for s in t['selectedSlugs']],
                           'pri': [[int(str(p['slug']).replace('node-', '')), p['name'], p['type'], ic(p.get('iconURL'))] for p in t.get('priorityList') or []]}
            elif t not in (None, [], {}):
                tree[k] = t
        variants.append({'id': v['id'], 'title': titles.get(v['id'], v['id']), **({'desc': descs[v['id']]} if descs.get(v['id']) else {}),
                         'eq': eq, 'gems': gems, 'req': (v.get('skillGems') or {}).get('gemRequirements'), 'tree': tree})
    rich = []
    for c in d['content']:
        if 'RichText' in c['__typename']:
            v = c['data'].get('simplifiedContent') or c['data'].get('content') or c['data'].get('contentV2')
            r = v and (v.get('value') if isinstance(v, dict) and 'value' in v else v)
            x = txt(r['root']).strip() if r and isinstance(r, dict) and r.get('root') else ''
            if x: rich.append({'t': c['data'].get('title'), 'x': x})
    return {'id': d['id'], 'slug': d['slugifiedName'], 'name': d['data']['name'], 'author': d['author']['name'],
            'updated': d['updatedAt'], 'fav': (d.get('favorites') or {}).get('favoritesCount'),
            'tags': [t['groupSlug'] + ':' + t['name'] for t in d['tags']['data']], 'variants': variants, 'rich': rich,
            'url': url, 'fetched': NOW}


def icon_data(path):
    from PIL import Image
    b = get(CDN + path[1:], binary=True)
    im = Image.open(io.BytesIO(b)).convert('RGBA')
    s = min(1, 72 / max(im.size))
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    out = io.BytesIO(); im.save(out, 'WEBP', quality=85)
    return 'data:image/webp;base64,' + base64.b64encode(out.getvalue()).decode()


# ---------------- poe.ninja ----------------
def pb(buf):
    out, p = [], 0
    def v():
        nonlocal p
        r = s = 0
        while True:
            b = buf[p]; p += 1
            r |= (b & 127) << s; s += 7
            if not b & 128: return r
    while p < len(buf):
        key = v(); f, w = key >> 3, key & 7
        if w == 0: out.append((f, v()))
        elif w == 2:
            L = v(); out.append((f, buf[p:p + L])); p += L
        elif w == 5: p += 4
        elif w == 1: p += 8
        else: raise ValueError('wire type %d' % w)
    return out


def packed(buf):
    out, p = [], 0
    while p < len(buf):
        r = s = 0
        while True:
            b = buf[p]; p += 1
            r |= (b & 127) << s; s += 7
            if not b & 128: break
        out.append(r)
    return out


def s_(b): return b.decode('utf-8')
def first(lst, f, d=None): return next((v for k, v in lst if k == f), d)


_dict = {}
def ndic(h):
    if h in _dict: return _dict[h]
    b = get('https://poe.ninja/api/lookup/poe2/builds/dictionary/' + h, binary=True)
    n = int.from_bytes(b[12:16], 'little')
    for p in range(16, len(b) - n):
        lens = b[p:p + n]
        if all(1 <= x <= 120 for x in lens):
            tot = sum(lens)
            if p + n + tot <= len(b) and len(b) - (p + n + tot) < 64:
                q, out = p + n, []
                for L in lens: out.append(b[q:q + L].decode('utf-8')); q += L
                _dict[h] = out; return out
    raise RuntimeError('사전 형식을 못 읽음: ' + h)


def ninja_meta(base, params, top_n, dim_n):
    buf = get(base + '?' + params, binary=True)
    top = pb(first(pb(buf), 1))
    total = first(top, 1)
    dh = {}
    for f, v in top:
        if f == 6:
            r = pb(v); dh[s_(first(r, 1))] = s_(first(r, 2))
    dims = {}
    for f, v in top:
        if f != 2: continue
        r = pb(v); name, dn = s_(first(r, 1)), s_(first(r, 2)); D = ndic(dh[dn])
        ent = []
        for k, e in r:
            if k != 3: continue
            e = pb(e); i, c = first(e, 1, 0), first(e, 2, 0)
            ent.append([D[i] if i < len(D) else i, round(c * 100 / total, 1)])
        dims[name] = sorted(ent, key=lambda x: -x[1])[:dim_n]
    cols = {}
    for f, v in top:
        if f == 12:
            r = pb(v); cols[s_(first(r, 1))] = r
    sv = lambda n: [s_(v) for k, v in cols.get(n, []) if k == 7]
    def nv(n):
        p = first(cols.get(n, []), 6); return packed(p) if p else []
    def lists(n):
        out = []
        for k, v in cols.get(n, []):
            if k == 9:
                p = first(pb(v), 1); out.append(packed(p) if p else [])
        return out
    gd, cd = ndic(dh['gem']), ndic(dh['class'])
    kd = ndic(dh['keypassive']) if 'keypassive' in dh else None
    names, acc, lvl, life, es, ehp, dps, cls = sv('name'), sv('account'), nv('level'), nv('life'), nv('energyshield'), sv('ehp__str'), sv('dps.total'), nv('class')
    sk, kp = lists('skills'), lists('keypassives')
    chars = []
    for i, n in enumerate(names[:top_n]):
        chars.append({'n': n, 'a': acc[i], 'c': cd[cls[i]] if i < len(cls) else '', 'l': lvl[i], 'life': life[i], 'es': es[i],
                      'ehp': ehp[i], 'dps': dps[i] if i < len(dps) else '',
                      'sk': [gd[x] for x in (sk[i] if i < len(sk) else [])], 'kp': [kd[x] if kd else x for x in (kp[i] if i < len(kp) else [])]})
    return {'total': total, 'dims': dims, 'chars': chars}


def ninja_all():
    idx = json.loads(get('https://poe.ninja/poe2/api/data/index-state'))
    lg = next(l for l in idx['buildLeagues'] if l.get('indexed') and not l.get('hardcore') and not l.get('isPrivate'))
    page = htmlmod.unescape(get(f"https://poe.ninja/poe2/builds/{lg['url']}"))
    ver = re.search(r'"version":\[0,"([0-9a-f]{64})"\]', page).group(1)
    snap = re.search(r'"snapshotName":\[0,"([^"]+)"\]', page).group(1)
    base = f'https://poe.ninja/api/protected/poe2/builds/{ver}/search'
    ov = 'overview=' + snap
    a = ninja_meta(base, ov, 0, 40)
    trap = ninja_meta(base, f'class={MY_CLASS}&weaponmode={MY_WEAPON}&{ov}', 100, 30)
    infil = ninja_meta(base, f'class={MY_CLASS}&{ov}', 0, 12)
    return {'fetched': NOW, 'league': lg['name'], 'leagueUrl': lg['url'],
            'all': {'total': a['total'], 'dims': {k: a['dims'][k] for k in ('class', 'weaponmode', 'skills')}},
            'infil': {'total': infil['total'], 'dims': {k: infil['dims'][k] for k in ('weaponmode', 'skills')}},
            'trap': trap}


def main():
    old = json.load(open(RAW))
    new = {'meta': old['meta'], 'builds': old['builds'], 'icons': old.get('icons', {})}
    ok = []
    try:
        new['meta'] = ninja_all(); ok.append('메타')
        print('poe.ninja 완료:', new['meta']['league'], new['meta']['all']['total'], '명')
    except Exception as e:
        print('::warning::poe.ninja 실패, 이전 메타 유지:', e)
    try:
        builds = [mob_build(u) for u in BUILDS]
        new['builds'] = builds; ok.append('가이드')
        print('mobalytics 완료:', [b['name'] for b in builds])
    except Exception as e:
        print('::warning::mobalytics 실패, 이전 가이드 유지:', e)
    need = set(re.findall(r'"(~[^"]+)"', json.dumps(new['builds'])))
    icons = {k: v for k, v in new['icons'].items() if k in need}
    for p in sorted(need - set(icons)):
        try: icons[p] = icon_data(p)
        except Exception as e: print('::warning::아이콘 실패', p, e)
    new['icons'] = icons
    json.dump(new, open(RAW, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('갱신:', ', '.join(ok) or '없음')
    if not ok: sys.exit(1)


if __name__ == '__main__':
    main()
