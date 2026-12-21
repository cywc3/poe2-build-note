// 공식 거래소 스탯 목록: 이 페이지 사이트의 /api/trade2/data/stats → { fetched, host, m: { 스탯 id: [문장…] } } (유사(pseudo) 묶음 제외)
// 영어(www.pathofexile.com)·한국어(poe.kakaogames.com)를 각각 받아 웹이 같은 id끼리 짝지어 장비 옵션 한글 변환에 씀. 로그인 필요 없는 공개 자료.
const r = await fetch('/api/trade2/data/stats', { credentials: 'include' });
if (!r.ok) throw new Error('거래소 스탯 목록 HTTP ' + r.status);
const j = await r.json(); const m = {};
for (const g of j.result || []) { if (g.id === 'pseudo') continue; for (const e of g.entries || []) (m[e.id] = m[e.id] || []).push(e.text); }
return { fetched: new Date().toISOString(), host: location.host, m };
