// 폰 앱의 숨은 브라우저가 카카오 거래소(poe.kakaogames.com/trade2) 페이지 안에서 실행하는 검색 스크립트 (async 함수 본문).
// 사용자가 앱의 로그인 창에서 직접 로그인·사람 확인을 해 둔 상태(쿠키)를 그대로 씀. 거래소 사이트가 검색할 때와 같은 API.
// ARGS = { league?: 리그 이름, jobs: [{ key, query }], rules: [{ cur, max }], status: 'securable'|'online'|'any', per: 칸마다 보여줄 개수 }
// 칸 하나가 끝날 때마다 PoeBot.progress(__JOB, JSON) 으로 바로 보내고, 끝나면 { league } 를 돌려줌.
// 로그인이 풀렸거나 사람 확인이 필요하면 'LOGIN' 오류.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const send = o => { try { PoeBot.progress(__JOB, JSON.stringify(o)); } catch (e) { } };
if (/^\/login/.test(location.pathname) || !/kakaogames\.com$/.test(location.hostname) || /잠시만|just a moment/i.test(document.title)) throw new Error('LOGIN');

// 거래소가 알려주는 요청 한도(X-Rate-Limit-*)를 보고 한도에 가까우면 기다림
async function pace(r) {
  let wait = 0;
  for (const kind of ['Ip', 'Account']) {
    const rule = r.headers.get('X-Rate-Limit-' + kind), state = r.headers.get('X-Rate-Limit-' + kind + '-State');
    if (!rule || !state) continue;
    const R = rule.split(',').map(x => x.split(':').map(Number)), S = state.split(',').map(x => x.split(':').map(Number));
    R.forEach(([max, period], i) => { const used = (S[i] || [0])[0]; if (used >= max - 1) wait = Math.max(wait, period * 1000); });
  }
  await sleep(Math.max(wait, 900));
}
async function api(path, body) {
  for (let t = 0; t < 4; t++) {
    const r = await fetch('/api/trade2' + path, body ? { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'include' });
    if (r.status === 429) { const s = +(r.headers.get('Retry-After') || 10); send({ wait: s }); await sleep(s * 1000 + 500); continue; }
    if (r.status === 401 || r.status === 403) throw new Error('LOGIN');
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error((j && j.error && j.error.message) || ('HTTP ' + r.status));
    await pace(r);
    return j;
  }
  throw new Error('거래소 요청 한도에 걸렸어요. 잠시 뒤 다시 해 주세요');
}

let league = ARGS.league;
const m = location.pathname.match(/\/trade2\/search\/poe2\/([^/]+)/);
if (!league && m) league = decodeURIComponent(m[1]);
if (!league) {
  const L = await api('/data/leagues');
  const list = (L.result || []).filter(l => !l.realm || l.realm === 'poe2');
  const pick = list.find(l => !/standard|hardcore|hc |ssf|스탠다드|하드코어/i.test(l.id + ' ' + (l.text || ''))) || list[0];
  league = pick && pick.id;
}
if (!league) throw new Error('리그를 찾지 못했어요');
send({ league });

const modText = x => typeof x === 'string' ? x : (x && (x.description || x.text)) || '';
const slim = r => {
  const it = r.item || {}, ls = r.listing || {};
  return {
    id: r.id, name: it.name || '', type: it.typeLine || it.baseType || '', rarity: it.rarity || '', ilvl: it.ilvl, icon: it.icon,
    mods: [...(it.implicitMods || []).map(modText).map(t => '※ ' + t), ...(it.runeMods || []).map(modText), ...(it.explicitMods || []).map(modText), ...(it.desecratedMods || []).map(modText)].filter(Boolean),
    corrupted: !!it.corrupted,
    price: ls.price ? { amount: ls.price.amount, cur: ls.price.currency } : null,
    seller: ls.account && (ls.account.lastCharacterName || ls.account.name), online: !!(ls.account && ls.account.online),
    whisper: ls.whisper || '', indexed: ls.indexed,
  };
};

for (const job of ARGS.jobs) {
  const seen = new Set(), items = []; let total = 0, qid = null, err = null;
  for (const rule of ARGS.rules) {
    try {
      const q = JSON.parse(JSON.stringify(job.query));
      q.query = q.query || {};
      q.query.status = { option: ARGS.status || 'securable' };
      q.query.filters = q.query.filters || {};
      q.query.filters.trade_filters = { filters: { price: { option: rule.cur, max: +rule.max } } };
      q.sort = { price: 'asc' };
      const res = await api('/search/poe2/' + encodeURIComponent(league), q);
      total += res.total || 0; qid = qid || res.id;
      const ids = (res.result || []).slice(0, ARGS.per || 5);
      if (ids.length) {
        const f = await api('/fetch/' + ids.join(',') + '?query=' + encodeURIComponent(res.id) + '&realm=poe2');
        for (const r of f.result || []) if (r && !seen.has(r.id)) { seen.add(r.id); items.push({ ...slim(r), rule: rule.cur, qid: res.id }); }
      }
    } catch (e) {
      if (e.message === 'LOGIN') throw e;
      err = e.message;
    }
  }
  send({ key: job.key, total, qid, items, err, at: Date.now() });
}
return { league };
