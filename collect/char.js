// 폰 앱의 숨은 브라우저가 poe.ninja 페이지 안에서 실행하는 "내 캐릭터" 수집 스크립트 (async 함수 본문).
// 사이트가 캐릭터 페이지를 열 때와 같은 경로: 프로필의 캐릭터 목록 → 캐릭터 모델(JSON).
// ARGS = { acc: '용스-3204', name: '캐릭터 이름'(없으면 지금 플레이 중인 캐릭터), refresh: true/false }
// refresh 면 poe.ninja 의 '캐릭터 새로고침'(로그인 필요)을 누른 것과 같은 요청을 보내고, 새 데이터가 올라올 때까지 잠깐 기다림.
// 돌려주는 값은 원본(영어). 한글 변환은 웹(tr.js)이 함.
const NOW = new Date().toISOString();
const V = () => Math.floor(Date.now() / 1000); // 캐시를 피하려고 매번 다른 버전 번호
const enc = encodeURIComponent;
const getJ = async u => { const r = await fetch(u, { credentials: 'include' }); if (!r.ok) throw new Error(u.split('?')[0] + ' HTTP ' + r.status); return r.json(); };
const clean = s => String(s || '').replace(/\[([^\]|]+)\|([^\]]+)\]/g, '$2').replace(/\[([^\]]+)\]/g, '$1');
const wait = ms => new Promise(r => setTimeout(r, ms));

const acc = String(ARGS.acc || '').trim().replace('#', '-');
if (!acc) throw new Error('계정 이름이 없어요');

// 1) 캐릭터 목록 (poe.ninja 프로필)
const list = await getJ('/poe2/api/profile/characters/' + enc(acc) + '/' + V());
const idx = await getJ('/poe2/api/data/index-state');
const live = new Set((idx.buildLeagues || []).filter(l => l.indexed || !l.hardcore).map(l => l.url));
const chars = list.map(c => ({ name: c.name, level: c.level, cls: c.className, league: c.league, leagueUrl: c.leagueUrl, cur: !!c.isCurrent, updated: c.updated }));
let me = ARGS.name ? chars.find(c => c.name === ARGS.name) : null;
if (!me) me = chars.find(c => c.cur) || chars.filter(c => live.has(c.leagueUrl)).sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))[0] || chars[0];
if (!me) throw new Error('poe.ninja 프로필에 캐릭터가 없어요 (계정: ' + acc + ')');

const modelUrl = () => '/api/protected/characters/poe2/profile/characters/' + enc(acc) + '/' + enc(me.leagueUrl) + '/' + enc(me.name) + '/model/' + V();
const load = async () => { const j = await getJ(modelUrl()); if (j.type !== 'found' || !j.charModel) throw new Error('캐릭터 데이터를 못 찾음 (' + (j.type || '?') + ')'); return j.charModel; };

let m = await load();

// 2) 새로고침 (poe.ninja 로그인 상태에서만 됨)
let refreshed = null;
if (ARGS.refresh) {
  const before = m.updatedUtc;
  const r = await fetch('/poe2/api/account/refresh-character/' + enc(me.leagueUrl) + '/' + enc(me.name), { method: 'POST', credentials: 'include' });
  if (r.status === 401 || r.status === 403) refreshed = 'login';
  else if (r.status === 429) refreshed = 'wait';
  else if (!r.ok) refreshed = 'fail:HTTP ' + r.status;
  else {
    refreshed = 'same';
    for (let i = 0; i < 8; i++) { await wait(2500); m = await load(); if (m.updatedUtc !== before) { refreshed = 'ok'; break; } }
  }
}

// 3) 필요한 것만 추려서
const D = m.defensiveStats || {};
const lvOf = d => { const p = (d && d.properties || []).find(p => p.name === 'Level'); return p && p.values && p.values[0] ? parseInt(p.values[0][0], 10) || null : null; };
const skills = (m.skills || []).map(s => {
  const g = (s.allGems || [])[0]; if (!g) return null;
  const d = g.itemData || {};
  return { n: g.name, lv: lvOf(d), sup: (d.socketedItems || []).filter(x => x.support || (x.typeLine || x.baseType)).map(x => x.typeLine || x.baseType) }; // 신성 모독에 낀 반발처럼 보조젬 칸의 스킬 젬도 넣음
}).filter(Boolean);
const item = x => {
  const d = x.itemData || {};
  return {
    slot: d.inventoryId, x: d.x, n: d.name || '', b: d.baseType || d.typeLine, t: d.typeLine, r: d.rarity || '',
    im: (d.implicitMods || []).map(clean), m: [...(d.explicitMods || []), ...(d.fracturedMods || []), ...(d.craftedMods || []), ...(d.desecratedMods || [])].map(clean),
    rune: (d.runeMods || []).map(clean), so: (d.sockets || []).length, ench: (d.enchantMods || []).map(clean), cor: !!d.corrupted,
    // 아이템 속성(물리 피해·초당 공격 횟수·치명타·방어도·회피·에너지 보호막·퀄리티 등): 이름 → 값 문자열
    p: Object.fromEntries((d.properties || []).filter(p => p.values && p.values.length).map(p => [clean(p.name), p.values.map(v => v[0]).join(', ')])),
  };
};
const ascTaken = (m.passiveCounts || {}).ascendancy || 0;
// poe.ninja가 만든 PoB 코드 안의 계산 능력치(PlayerStat): DPS·치명타·회피 확률 등 poe.ninja 화면에 없는 것까지
let ps = {};
try {
  const code = String(m.pathOfBuildingExport || '').trim();
  if (code) { const bin = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const xml = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).text();
    for (const x of xml.matchAll(/<PlayerStat stat="([^"]+)" value="([^"]+)"/g)) { const v = parseFloat(x[2]); if (isFinite(v)) ps[x[1]] = Math.round(v * 100) / 100; }
    // PoB 계산값이 어느 스킬 기준인지 (Skills mainSocketGroup → 그 묶음의 첫 젬)
    try { const doc = new DOMParser().parseFromString(xml, 'text/xml'), S = doc.querySelector('Skills'), sel = S && S.querySelector('SkillSet[id="' + (S.getAttribute('activeSkillSet') || '1') + '"]') || S;
      const grp = sel ? sel.querySelectorAll('Skill')[(+(doc.querySelector('Build') || { getAttribute: () => 1 }).getAttribute('mainSocketGroup') || 1) - 1] : null;
      const g = grp && grp.querySelector('Gem'); if (g) ps._main = g.getAttribute('nameSpec') || ''; } catch (e) { } }
} catch (e) { ps = {}; }
return {
  fetched: NOW, refreshed, acc, name: m.name, league: m.league, leagueUrl: me.leagueUrl, level: m.level, cls: m.class,
  updated: m.updatedUtc, checked: m.lastCheckedUtc, chars,
  stats: {
    life: D.life, es: D.energyShield, mana: D.mana, spirit: D.spirit, ms: D.movementSpeed, armour: D.armour, eva: D.evasionRating,
    str: D.strength, dex: D.dexterity, int: D.intelligence, ehp: D.effectiveHealthPool,
    res: [D.fireResistance, D.coldResistance, D.lightningResistance, D.chaosResistance],
    resMax: [D.fireResistanceMax, D.coldResistanceMax, D.lightningResistanceMax, D.chaosResistanceMax],
    resOver: [D.fireResistanceOverCap, D.coldResistanceOverCap, D.lightningResistanceOverCap, D.chaosResistanceOverCap],
    resPen: 60, // poe.ninja 는 엔드게임 기준(원소 저항 -60%)으로 계산함
  },
  ps,
  // poe.ninja가 스킬마다 계산한 DPS: [{ n: 스킬 영어 이름, dps, dot }]
  skd: (m.skills || []).flatMap(s => (s.dps || []).map(d => ({ n: d.name, dps: Math.round(d.dps || 0), dot: Math.round(d.dotDps || 0) }))).filter(d => d.n && (d.dps || d.dot)),
  skills,
  items: [...(m.items || []), ...(m.flasks || [])].map(item),
  // 패시브 트리 주얼 (칸 이름 PassiveJewels 등)
  jewels: (m.jewels || []).map(x => ({ ...item(x), slot: 'Jewel' })),
  tree: { main: m.passiveSelection || [], s1: m.passiveSelectionSet1 || [], s2: m.passiveSelectionSet2 || [], s3: m.passiveSelectionSet3 || [], attr: m.passiveSkillOverrides || {} },
  points: { passives: (m.passiveCounts || {}).passives || 0, asc: ascTaken },
};
