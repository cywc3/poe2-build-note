"""gem_tiers.json 빠진 젬 채우기 + gem_icons.json 만들기.
- gem_desc.json(poe2db 한국어판)의 g(필요한 미가공 젬 등급)로 skill/spirit/support 표에 없는 젬을 더함. '유지형' 태그는 정신젬, '보조' 태그는 보조젬.
- gem_icons.json = { f: {젬 영어 이름: poe.ninja 아이콘 파일(assets.poe.ninja/poe2/skills/<파일>)}, k: {젬 아닌 스킬: 'a' 전직 | 'w' 무기 | 'u:고유 이름' 아이템 | '?' 모름} }
  아이콘 표 원본은 poe.ninja 번들(_astro/a.mQzwFguA.mjs)의 '젬 이름 → 아이콘' 객체를 내장 브라우저에서 뽑아 tools/raw/ninja_gem_icons.json 에 둠."""
import json, os, re
H = os.path.dirname(__file__); R = lambda *p: os.path.join(H, *p)
gd = json.load(open(R('..', 'gem_desc.json'))); t = json.load(open(R('..', 'gem_tiers.json')))
gi = json.load(open(R('raw', 'ninja_gem_icons.json'))); d = json.load(open(R('..', 'dict.json')))
num = lambda g: int(re.match(r'\s*(\d+)', str(g)).group(1)) if g and re.match(r'\s*(\d+)', str(g)) else None
add = {'skill': 0, 'spirit': 0, 'support': 0}
have = {k.lower() for g in ('skill', 'spirit', 'support', 'granted') for k in t.get(g, {})}
for n, v in gd.items():
    lv = num(v.get('g'))
    if lv is None or n.lower() in have: continue
    tags = v.get('t') or ''
    g = 'support' if '보조' in tags else 'spirit' if '유지형' in tags else 'skill'
    t[g][n] = lv; add[g] += 1
t['_출처'] = 'poe2db.tw Skill_Gems·Support_Gems·Spirit 젬 페이지 (2026-12-14) + gem_desc.json 등급으로 채움 (2026-12-21). 값 = 필요한 미가공 젬 레벨(티어)'
json.dump(t, open(R('..', 'gem_tiers.json'), 'w'), ensure_ascii=False, indent=0)
slug = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
uniq = {slug(k): k for k in d['uniques']}
ASC = {"Maligaro's Extraction", "Cadigan's Masterwork", "Remnants of Kalguur", "Leylines"}  # 인필트레이터 전직(표적 노드·캐디건의 대장간 선택지)으로 생기는 스킬
kind = {}
tiered = {k.lower() for g in ('skill', 'spirit', 'support') for k in t[g]}
for n, f in gi.items():
    base = n.split('#')[0]
    if base.lower() in tiered: continue
    if '#Ascendancy' in n or base in ASC: kind[base] = 'a'
    elif 'defaultskill' in f: kind.setdefault(base, 'w')
    elif slug(f[:-5]) in uniq: kind.setdefault(base, 'u:' + uniq[slug(f[:-5])])
    elif base in gd and not gd[base].get('g'): kind.setdefault(base, '?')
for n in ASC: kind[n] = 'a'
icons = {n.split('#')[0]: f for n, f in gi.items() if '#' not in n}
for n, f in gi.items():
    icons.setdefault(n.split('#')[0], f)
json.dump({'f': icons, 'k': kind}, open(R('..', 'gem_icons.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('등급 추가', add, '아이콘', len(icons), '젬 아닌 스킬', len(kind))
