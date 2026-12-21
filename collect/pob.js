// 폰 앱의 숨은 브라우저가 poe.ninja 페이지 안에서 실행하는 PoB(Path of Building) 링크 수집 스크립트 (async 함수 본문).
// poe.ninja 'Path of Building link' 페이지(/poe2/pob/<id>)가 받는 원본 코드(/poe2/pob/raw/<id>)를 풀어서 젬·장비·패시브만 추림.
// ARGS = { id: 'PoB 링크 id', url: '원래 주소' }
// 돌려주는 값: { url, id, level, cls, asc, fetched, skills: [{ g: ['젬 영어 이름', …], on }], items: [{ slot, r, n, b }], nodes: [패시브 번호…] }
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
const skills = [...doc.querySelectorAll('Skills Skill')].map(s => ({
  on: s.getAttribute('enabled') !== 'false', slot: s.getAttribute('slot') || '',
  g: [...s.querySelectorAll('Gem')].filter(g => g.getAttribute('enabled') !== 'false').map(g => g.getAttribute('nameSpec') || '').filter(Boolean),
})).filter(s => s.on && s.g.length);
// 장비: 지금 장비 세트에 끼운 것만
const raw = new Map([...doc.querySelectorAll('Items > Item')].map(i => [i.getAttribute('id'), i.textContent.trim().split('\n').map(x => x.trim())]));
const set = doc.querySelector('Items ItemSet[id="' + (doc.querySelector('Items') || { getAttribute: () => '1' }).getAttribute('activeItemSet') + '"]') || doc.querySelector('Items ItemSet');
const items = [...(set ? set.querySelectorAll('Slot') : [])].filter(s => s.getAttribute('itemId') && s.getAttribute('itemId') !== '0').map(s => {
  const L = raw.get(s.getAttribute('itemId')) || [];
  const rar = (L[0] || '').replace(/^Rarity:\s*/i, '').toLowerCase();
  // 레어·고유는 2줄째 이름 + 3줄째 베이스, 일반·마법은 2줄째가 베이스
  const two = rar === 'rare' || rar === 'unique';
  return { slot: s.getAttribute('name'), r: rar, n: two ? L[1] : '', b: two ? L[2] : L[1] };
}).filter(x => x.b || x.n);
// 보석 홈의 주얼 (트리 홈)
doc.querySelectorAll('Spec Sockets Socket').forEach(s => { const L = raw.get(s.getAttribute('itemId')); if (!L) return; const rar = (L[0] || '').replace(/^Rarity:\s*/i, '').toLowerCase(); items.push({ slot: 'Jewel', r: rar, n: rar === 'unique' || rar === 'rare' ? L[1] : '', b: rar === 'unique' || rar === 'rare' ? L[2] : L[1] }); });
const spec = doc.querySelector('Spec');
const nodes = String(spec && spec.getAttribute('nodes') || '').split(',').map(x => parseInt(x, 10)).filter(x => x > 0);
return { url: ARGS.url || ('https://poe.ninja/poe2/pob/' + id), id, level: +B.getAttribute('level') || 0, cls: B.getAttribute('className') || '', asc: B.getAttribute('ascendClassName') || '', fetched: new Date().toISOString(), skills, items, nodes };
