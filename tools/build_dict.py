# poe.ninja 한국어·영어 사전(tools/raw/ko.json)으로 웹에서 쓰는 한글 변환 사전 dict.json 을 만듦.
# 실행: python3 tools/build_dict.py
import json, re
K = json.load(open('tools/raw/ko.json'))
ko = {}
for v in K['ko'].values():
    for k, x in v.items():
        if isinstance(x, dict): ko.setdefault(k, {}).update(x)
ken, kko = {}, {}
for v in K['en'].values(): ken.update(v['stats'])
for v in K['ko'].values():
    if 'stats' in v: kko.update(v['stats'])
def disp(t): return re.sub(r'\[([^\]|]+)\|([^\]]+)\]', r'\2', re.sub(r'\[([^\]|]+)\]', r'\1', t))
pats = []
for sid, vs in ken.items():
    kv = kko.get(sid)
    if not kv: continue
    for i, v in enumerate(vs):
        if i >= len(kv): break
        en, kt = disp(v['t']), disp(kv[i]['t'])
        if not re.search(r'\{\d+', en) and en == kt: continue
        pats.append([en, kt])
pats.sort(key=lambda p: -len(p[0]))
# 사전에 없는 장비 옵션: poe.ninja 한국어 툴팁 표기에 맞춘 수동 표 (JS 정규식, 치환은 $1 $2)
MANUAL = [
 [r'^(\d+)% increased Energy Shield$', '에너지 보호막 $1% 증가'],
 [r'^(\d+)% increased Rarity of Items found$', '아이템 희귀도 $1% 증가'],
 [r'^(\d+)% increased Physical Damage$', '물리 피해 $1% 증가'],
 [r'^(\d+)% reduced Attribute Requirements$', '능력치 요구 사항 $1% 감소'],
 [r'^(\d+)% increased Evasion and Energy Shield$', '회피 및 에너지 보호막 $1% 증가'],
 [r'^([\d.]+) Life Regeneration per second$', '초당 생명력 $1 재생'],
 [r'^(\d+)% of Recovery applied Instantly$', '회복량의 $1%가 즉시 적용됨'],
 [r'^(\d+)% Chance to gain a charge when you kill an enemy$', '적 처치 시 $1% 확률로 충전 1회 획득'],
 [r'^(\d+)% increased maximum Charges$', '최대 충전 $1% 증가'],
 [r'^(\d+)% reduced Duration of Bleeding on You$', '플레이어에게 적용되는 출혈 지속시간 $1% 감소'],
 [r'^(\d+)% increased Amount Recovered$', '회복량 $1% 증가'],
 [r'^Adds (\d+) to (\d+) Physical Damage to Attacks$', '공격에 물리 피해 $1~$2 추가'],
 [r'^Adds (\d+) to (\d+) Lightning Damage$', '번개 피해 $1~$2 추가'],
 [r'^Adds (\d+) to (\d+) Physical Damage$', '물리 피해 $1~$2 추가'],
 [r'^Leeches ([\d.]+)% of Physical Damage as Life$', '물리 피해의 $1%를 생명력으로 흡수'],
 [r'^Recover (\d+) Life when Used$', '사용 시 생명력 $1 회복'],
 # poe2db 한국어판 고유 아이템 페이지 표기 (거래소 목록에 없는 문장)
 [r'^(\d+)% increased Armour, Evasion and Energy Shield$', '방어도, 회피, 에너지 보호막 $1% 증가'],
 [r'^Has (\d+) Charm Slots?$', '호신부 슬롯 $1개'],
 [r'^Projectile Attacks Chain an additional time$', '투사체 공격 시 1회 추가 연쇄'],
 [r'^Hits with this Weapon Impale (\d+) times$', '이 무기로 명중 시 꿰뚫기 $1회 유발'],
]
# Exiled Exchange 2 영어·한국어 옵션 문장(tools/build_ee2.py) — poe.ninja 사전·수동 표에 없을 때 씀. 아이템 이름도 빠진 것만 채움
EE = json.load(open('tools/raw/ee2_ko.json', encoding='utf-8'))
for k in ('uniques', 'bases'):
    for en, kv in EE[k].items(): ko[k].setdefault(en, kv)
ee = sorted(EE['stats'], key=lambda p: -len(p[0]))
out = {'ee': ee, 'gems': ko['gems'], 'gs': ko['grantedSkills'], 'bases': ko['bases'], 'uniques': ko['uniques'], 'nodes': ko['nodes'],
       'asc': {**ko['ascendancies'], **ko['classes']}, 'pats': pats, 'manual': MANUAL}
json.dump(out, open('dict.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('pats', len(pats))
