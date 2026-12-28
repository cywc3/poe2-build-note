"""Craft of Exile 2 보내기용: 영어 옵션 문장 틀(숫자 → #) → 접두(p)/접미(s).
RePoE poe2 data/mods.json 의 일반 아이템 접두·접미 옵션 text 로 만듦.
사용: python3 tools/build_affix.py <RePoE poe2 data 폴더>  → affix.json"""
import json, re, sys, collections
src = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/repoe-fork/poe2/data'
mods = json.load(open(src + '/mods.json'))
def tmpl(s):
    s = re.sub(r'\[([^|\]]*)\|([^\]]*)\]', r'\2', s)
    s = re.sub(r'\[([^\]]*)\]', r'\1', s)
    s = re.sub(r'\(\s*-?[\d.]+\s*-\s*-?[\d.]+\s*\)', '#', s)
    s = re.sub(r'[+-]?\d+(?:\.\d+)?', '#', s)
    s = s.replace('+#', '#')
    return re.sub(r'\s+', ' ', s.lower()).strip()
cnt = collections.defaultdict(collections.Counter)
for k, v in mods.items():
    g = v.get('generation_type')
    if g not in ('prefix', 'suffix') or v.get('domain') not in ('item', 'misc'): continue
    t = v.get('text')
    if not t: continue
    lines = [l for l in t.split('\n') if l.strip()]
    for l in lines: cnt[tmpl(l)][g[0]] += 1
    if len(lines) > 1: cnt[tmpl('\n'.join(lines))][g[0]] += 1
out = {t: c.most_common(1)[0][0] for t, c in cnt.items()}
json.dump(out, open('affix.json', 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
print(len(out), 'templates')
