# 원본 데이터(tools/raw)를 한글판 명칭으로 바꿔 data.json 을 만듦. 저장소 루트에서 실행: python3 tools/translate.py
import json,re,sys
K=json.load(open('tools/raw/ko.json'))
B=json.load(open('tools/raw/bundle.json'))
ko={}; 
for v in K['ko'].values(): 
    for k,x in v.items(): ko.setdefault(k,{}).update(x) if isinstance(x,dict) else None
GEM=ko['gems']; BASE=ko['bases']; UNI=ko['uniques']; NODE=ko['nodes']; ASC={**ko['ascendancies'],**ko['classes']}; GS=ko['grantedSkills']
# stats en->ko
ken={}; kko={}
for v in K['en'].values(): ken.update(v['stats'])
for k,v in K['ko'].items():
    if 'stats' in v: kko.update(v['stats'])
def disp(t): return re.sub(r'\[([^\]|]+)\|([^\]]+)\]',r'\2',re.sub(r'\[([^\]|]+)\]',r'\1',t))
pats=[]
for sid,vs in ken.items():
    kv=kko.get(sid)
    if not kv: continue
    for i,v in enumerate(vs):
        if i>=len(kv): break
        en=disp(v['t']); kt=disp(kv[i]['t'])
        parts=re.split(r'(\{\d+(?::[^}]*)?\})',en); rx=''; order=[]
        for p in parts:
            m=re.fullmatch(r'\{(\d+)(?::[^}]*)?\}',p)
            if m: rx+=r'([+-]?\d+(?:\.\d+)?)'; order.append(int(m.group(1)))
            else: rx+=re.escape(p)
        if not order and en==kt: continue
        pats.append((re.compile('^'+rx+'$',re.I),order,kt,len(en)))
# multi-line templates contain \n; fine
pats.sort(key=lambda x:-x[3])

MANUAL=[
 (r'^(\d+)% increased Energy Shield$', r'에너지 보호막 \1% 증가'),
 (r'^(\d+)% increased Rarity of Items found$', r'아이템 희귀도 \1% 증가'),
 (r'^(\d+)% increased Physical Damage$', r'물리 피해 \1% 증가'),
 (r'^(\d+)% reduced Attribute Requirements$', r'능력치 요구 사항 \1% 감소'),
 (r'^(\d+)% increased Evasion and Energy Shield$', r'회피 및 에너지 보호막 \1% 증가'),
 (r'^([\d.]+) Life Regeneration per second$', r'초당 생명력 \1 재생'),
 (r'^(\d+)% of Recovery applied Instantly$', r'회복량의 \1%가 즉시 적용됨'),
 (r'^(\d+)% Chance to gain a charge when you kill an enemy$', r'적 처치 시 \1% 확률로 충전 1회 획득'),
 (r'^(\d+)% increased maximum Charges$', r'최대 충전 \1% 증가'),
 (r'^(\d+)% reduced Duration of Bleeding on You$', r'플레이어에게 적용되는 출혈 지속시간 \1% 감소'),
 (r'^(\d+)% increased Amount Recovered$', r'회복량 \1% 증가'),
 (r'^Adds (\d+) to (\d+) Physical Damage to Attacks$', r'공격에 물리 피해 \1~\2 추가'),
 (r'^Adds (\d+) to (\d+) Lightning Damage$', r'번개 피해 \1~\2 추가'),
 (r'^Adds (\d+) to (\d+) Physical Damage$', r'물리 피해 \1~\2 추가'),
 (r'^Leeches ([\d.]+)% of Physical Damage as Life$', r'물리 피해의 \1%를 생명력으로 흡수'),
 (r'^Recover (\d+) Life when Used$', r'사용 시 생명력 \1 회복'),
]
miss=set()
def tmod(line):
    s=line
    for rx,order,kt,_ in pats:
        m=rx.match(s)
        if m:
            vals={o:m.group(i+1) for i,o in enumerate(order)}
            def rep(mm):
                n=int(mm.group(1)); v=vals.get(n,'?'); fmt=mm.group(2) or ''
                if '+d' in fmt and not v.startswith(('+','-')): v='+'+v
                return v
            return re.sub(r'\{(\d+)(?::([^}]*))?\}',rep,kt)
    for a,b in MANUAL:
        if re.match(a,s): return re.sub(a,b,s)
    miss.add(line); return line
def tg(n):
    r=GEM.get(n) or GS.get(n)
    if not r: miss.add('GEM:'+n)
    return r or n
ROMAN={'i','ii','iii','iv','v'}
def gname(s): return ' '.join(w.upper() if w in ROMAN else w[:1].upper()+w[1:] for w in s.split('-'))
def tsup(slug):
    n=gname(slug)
    cands=[n, n.replace(' Of ',' of ').replace(' The ',' the '), n.replace(' Of ',' of ')]
    for c in cands:
        if c in GEM: return GEM[c]
    # case-insensitive search
    low={k.lower():v for k,v in GEM.items()}
    if n.lower() in low: return low[n.lower()]
    miss.add('SUP:'+slug); return n
def titem(it):
    if not it: return it
    n=it['n']; it['en']=n
    it['n']=(UNI.get(n) if it.get('u') else None) or BASE.get(n) or UNI.get(n) or (miss.add('ITEM:'+n) or n)
    it['m']=[('!' if m.startswith('!') else '')+tmod(m.lstrip('!')) for m in it['m']]
    return it
def tnode(n):
    r=NODE.get(n)
    if not r: miss.add('NODE:'+n)
    return r or n
TITLES={'lvl 1-5':'레벨 1-5','lvl 6-14':'레벨 6-14','lvl 15-30':'레벨 15-30','lvl 31-51':'레벨 31-51','lvl 52+ concussive':'레벨 52+ (진탕 덫)','lvl 90 Cluster traps':'레벨 90 (집속 덫)'}
for b in B['builds']:
    for v in b['variants']:
        v['title']=TITLES.get(v['title']) or re.sub(r'^lvl\s*','레벨 ',v['title'],flags=re.I)
        for k,x in v['eq'].items():
            if 'set1' in x or 'set2' in x:
                titem(x.get('set1')); titem(x.get('set2'))
            else: titem(x)
        for g in v['gems']:
            g['en']=g['n']; g['n']=tg(g['n'])
            g['sup']=[[s[0],s[1],tsup(s[0])] for s in g['sup']]
        for t in v['tree'].values():
            if isinstance(t,dict) and 'pri' in t:
                t['pri']=[[p[0],tnode(p[1]),p[2],p[3]] for p in t['pri']]
# 빌드 이름·메모 한글화: 원문이 알고 있는 문장과 같을 때만 바꿈 (작성자가 고치면 원문 그대로 둠)
NAMES={'[1.0] Shadow leveling Guide by Fubgun':'Fubgun 쉐도우 레벨링 가이드','[1.0] Fubgun Shadow Endgame Guide':'Fubgun 쉐도우 엔드게임 가이드'}
NOTES={
 'Follow the level variants above as you progress throughout the campaign, notes outside of gear stats will change below (gems/passive skill tree/playstyle).':'위의 레벨 구간을 따라 캠페인을 진행하세요. 장비 옵션 외에 젬·패시브 트리·플레이 방식 메모는 구간마다 바뀝니다.',
 'You need 6 ascendancy points to play this build, stick with /, until you get':'이 빌드는 전직 포인트 6개가 있어야 제대로 돌아갑니다. 그 전까지는 레벨링 구성을 유지하세요.',
}
RICH={'This is my endgame guide for shadow. \nLeveling Guide: https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide':'Fubgun의 쉐도우 엔드게임 가이드입니다. 레벨링은 레벨링 가이드를 따르세요.'}
for b in B['builds']:
    b['nameKo']=NAMES.get(b['name'], re.sub(r'^\[[\d.]+\]\s*','',b['name']))
    for v in b['variants']:
        if v.get('desc') in NOTES: v['desc']=NOTES[v['desc']]
    b['rich']=[{'t':'개요','x':RICH[r['x']]} if r['x'] in RICH else r for r in b.get('rich',[]) if r['t']!='Build Overview' or r['x'] in RICH]

# meta
WM={'Trap':'덫','Dual Dagger':'쌍단검','Bow / Quiver':'활 / 화살통','Dagger':'단검','Crossbow':'쇠뇌','Bow':'활','Two Handed Sword':'양손 검','Staff':'지팡이','Quarterstaff':'육척봉','Spear':'창','Two Handed Mace':'양손 철퇴','Sceptre':'셉터','Wand':'마법봉','Flail':'도리깨'}
def tdim(rows,f): return [[f(r[0]),r[1]] for r in rows]
M=B['meta']
def tcls(n): 
    r=ASC.get(n) or ASC.get(n.replace('Witch Hunter','Witchhunter'))
    if not r: miss.add('CLS:'+n)
    return r or n
def twm(n):
    if n in WM: return WM[n]
    return ' / '.join(WM.get(p.strip(),p.strip()) for p in n.split('/'))
def titm(n):
    m=re.match(r'^(Rare|Magic|Normal|Unique) (.*)$',n)
    if m: return n
    return UNI.get(n) or BASE.get(n) or (miss.add('MITEM:'+n) or n)
M['all']['dims']['class']=tdim(M['all']['dims']['class'],tcls)
M['all']['dims']['weaponmode']=tdim(M['all']['dims']['weaponmode'],twm)
M['all']['dims']['skills']=tdim(M['all']['dims']['skills'],tg)
M['infil']['dims']['weaponmode']=tdim(M['infil']['dims']['weaponmode'],twm)
M['infil']['dims']['skills']=tdim(M['infil']['dims']['skills'],tg)
T=M['trap']['dims']
T['class']=tdim(T['class'],tcls); T['weaponmode']=tdim(T['weaponmode'],twm)
for k in ['skills','allskills','spiritgems']: T[k]=tdim(T[k],tg)
T['items']=tdim(T['items'],titm); T['keypassives']=tdim(T['keypassives'],tnode); T['anointed']=tdim(T['anointed'],tnode)
for c in M['trap']['chars']:
    c['sk']=[tg(s) for s in c['sk'] if s]; c['c']=tcls(c['c'])
B['meta']['myClass']=tcls('Infiltrator')
json.dump(B,open('data.json','w'),ensure_ascii=False,separators=(',',':'))
print('patterns',len(pats)); print('MISS',len(miss)); print('\n'.join(sorted(miss)))
