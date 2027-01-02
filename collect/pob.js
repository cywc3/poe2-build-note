// 폰 앱의 숨은 브라우저가 poe.ninja 페이지 안에서 실행하는 PoB(Path of Building) 링크 수집 스크립트 (async 함수 본문).
// poe.ninja 'Path of Building link' 페이지(/poe2/pob/<id>)가 받는 원본 코드(/poe2/pob/raw/<id>)를 풀어서 젬·장비·패시브만 추림.
// ARGS = { id: 'PoB 링크 id', url: '원래 주소' }
// 돌려주는 값: { url, id, level, cls, asc, main: '주 스킬', fetched, skills: [{ g: ['젬 영어 이름', …], on }], items: [{ slot, r, n, b, ql: 퀄리티, im: [고정 옵션], m: [옵션] }], nodes: [패시브 번호… (무기 세트 노드 빼고)], sets: {s1:[세트 I 노드], s2:[세트 II], s3:[세트 III]}, ps: { PoB 계산 능력치 } }
// 한글 변환은 웹(tr.js)이 함.
const id = String(ARGS.id || '').trim();
if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('PoB 링크 id가 이상해요: ' + id);
const r = await fetch('/poe2/pob/raw/' + id, { credentials: 'include' });
if (!r.ok) throw new Error('PoB 코드를 못 받았어요 (HTTP ' + r.status + ')');
const code = (await r.text()).trim();
const bin = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const xml = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).text();
const doc = new DOMParser().parseFromString(xml, 'text/xml');
const B = doc.querySelector('Build');
if (!B) throw new Error('PoB 코드를 풀지 못했어요');
// 젬: 켜 둔 묶음만, 꺼 둔 젬은 뺌
const allSk = [...doc.querySelectorAll('Skills Skill')];
const mainSk = allSk[(+B.getAttribute('mainSocketGroup') || 1) - 1];
const main = mainSk ? ((mainSk.querySelector('Gem') || { getAttribute: () => '' }).getAttribute('nameSpec') || '') : '';
const skills = allSk.map(s => ({
  on: s.getAttribute('enabled') !== 'false', slot: s.getAttribute('slot') || '',
  g: [...s.querySelectorAll('Gem')].filter(g => g.getAttribute('enabled') !== 'false').map(g => g.getAttribute('nameSpec') || '').filter(Boolean),
})).filter(s => s.on && s.g.length);
// 장비: 지금 장비 세트에 끼운 것만
// 아이템 글: 'Implicits: N' 다음 N줄이 고정 옵션, 나머지가 옵션. {crafted} 같은 표시·정보 줄은 뺌
const INFO = /^(Unique ID|Item Level|Quality|Sockets|LevelReq|Level|Implicits|Rune|Radius|Limited to|Requires|Selected|Has Alt|Corrupted|Catalyst|Talisman|Prefix|Suffix|Evasion|Armour|Energy Shield|Ward|Spirit|Base Type Id|Crafted|League|Shaper|Elder)\b.*:/i;
const mods = L => { const i = L.findIndex(x => /^Implicits:\s*\d+/i.test(x)); if (i < 0) return { im: [], m: [] }; const n = parseInt(L[i].split(':')[1], 10) || 0;
  const cl = x => x.replace(/\{[^}]*\}/g, '').trim(); const im = L.slice(i + 1, i + 1 + n).map(cl).filter(Boolean);
  const m = L.slice(i + 1 + n).map(cl).filter(x => x && !INFO.test(x) && !/^(Corrupted|Mirrored|Unidentified)$/i.test(x)); return { im, m }; };
const raw = new Map([...doc.querySelectorAll('Items > Item')].map(i => [i.getAttribute('id'), i.textContent.trim().split('\n').map(x => x.trim())]));
const set = doc.querySelector('Items ItemSet[id="' + (doc.querySelector('Items') || { getAttribute: () => '1' }).getAttribute('activeItemSet') + '"]') || doc.querySelector('Items ItemSet');
const items = [...(set ? set.querySelectorAll('Slot') : [])].filter(s => s.getAttribute('itemId') && s.getAttribute('itemId') !== '0').map(s => {
  const L = raw.get(s.getAttribute('itemId')) || [];
  const rar = (L[0] || '').replace(/^Rarity:\s*/i, '').toLowerCase();
  // 레어·고유는 2줄째 이름 + 3줄째 베이스, 일반·마법은 2줄째가 베이스
  const two = rar === 'rare' || rar === 'unique';
  const q = (L.find(x => /^Quality:\s*\d+/i.test(x)) || '').replace(/\D+/g, '');
  return { slot: s.getAttribute('name'), r: rar, n: two ? L[1] : '', b: two ? L[2] : L[1], ql: q ? +q : 0, ...mods(L) };
}).filter(x => x.b || x.n);
// 보석 홈의 주얼 (트리 홈)
doc.querySelectorAll('Spec Sockets Socket').forEach(s => { const L = raw.get(s.getAttribute('itemId')); if (!L) return; const rar = (L[0] || '').replace(/^Rarity:\s*/i, '').toLowerCase(); items.push({ slot: 'Jewel', r: rar, n: rar === 'unique' || rar === 'rare' ? L[1] : '', b: rar === 'unique' || rar === 'rare' ? L[2] : L[1], ...mods(L) }); });
// PoB가 계산해 둔 능력치 (DPS·생명력·저항 등)
const ps = {}; doc.querySelectorAll('Build > PlayerStat').forEach(x => { const v = parseFloat(x.getAttribute('value')); if (isFinite(v)) ps[x.getAttribute('stat')] = Math.round(v * 100) / 100; });
if (main) ps._main = main;
// 트리: 켜 둔 Spec(Tree activeSpec, 1부터) — 무기 세트 노드는 Spec 안 <WeaponSet1/2/3 nodes="…"> 에 따로 있고, Spec nodes 에는 전부 섞여 있음
const specs = [...doc.querySelectorAll('Tree > Spec')], tr = doc.querySelector('Tree');
const spec = specs[(parseInt(tr && tr.getAttribute('activeSpec'), 10) || 1) - 1] || specs[0] || doc.querySelector('Spec');
const ids = t => String(t || '').split(',').map(x => parseInt(x, 10)).filter(x => x > 0);
const sets = {}; if (spec) [...spec.children].forEach(c => { const m = /^WeaponSet(\d)$/.exec(c.tagName); if (m) sets['s' + m[1]] = ids(c.getAttribute('nodes')); });
const inSet = new Set([].concat(...Object.values(sets)));
const nodes = ids(spec && spec.getAttribute('nodes')).filter(x => !inSet.has(x));
return { url: ARGS.url || ('https://poe.ninja/poe2/pob/' + id), id, level: +B.getAttribute('level') || 0, cls: B.getAttribute('className') || '', asc: B.getAttribute('ascendClassName') || '', main, fetched: new Date().toISOString(), skills, items, nodes, sets, ps };
