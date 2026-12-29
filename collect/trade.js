// 폰 앱의 숨은 브라우저가 카카오 거래소(poe.kakaogames.com/trade2) 페이지 안에서 실행하는 검색 스크립트 (async 함수 본문).
// 사용자가 앱의 로그인 창에서 직접 로그인·사람 확인을 해 둔 상태(쿠키)를 그대로 씀. 거래소 사이트가 검색할 때와 같은 API.
// ARGS = { league?: 리그 이름, jobs: [{ key, steps: [검색 조건…] }], rules: [{ cur, max }](비면 가격 조건 없음), per: 칸마다 보여줄 개수, rate?: 디바인 시세도 받기 }
// steps: 앞에서부터 검색해 매물이 나오는 첫 단계에서 멈춤 (디브 제한: 수치를 낮춰 가며). 결과에 step = 찾은 단계 번호.
// 칸 하나가 끝날 때마다 PoeBot.progress(__JOB, JSON) 으로 바로 보내고, 끝나면 { league } 를 돌려줌.
// 거래소 API가 막으면(401/403 — 사람 확인 등) 'LOGIN' 오류. 로그인은 없어도 됨.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const send = o => { try { PoeBot.progress(__JOB, JSON.stringify(o)); } catch (e) { } };
// 로그인 안 해도 거래소 API(검색·매물·화폐 거래)는 됨(2026-12-29 확인) → 페이지가 로그인·사람 확인 화면이어도 API를 그대로 시도하고, API가 401/403을 줄 때만 'LOGIN'
if (!/kakaogames\.com$/.test(location.hostname)) throw new Error('LOGIN');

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
const clean = t => String(t || '').replace(/\[([^\]|]+)\|([^\]]+)\]/g, '$2').replace(/\[([^\]]+)\]/g, '$1');
// 저항 합(조합 찾기용): 한국어·영어 문장 둘 다. 단일·모든 원소·두 가지 저항
function resOf(lines) {
  const o = { fire: 0, cold: 0, light: 0, chaos: 0 }, K = { '화염': 'fire', '냉기': 'cold', '번개': 'light', '카오스': 'chaos', Fire: 'fire', Cold: 'cold', Lightning: 'light', Chaos: 'chaos' };
  for (const l0 of lines) { const l = clean(l0).trim(); let m;
    if ((m = l.match(/^(화염|냉기|번개|카오스) 저항 \+?(-?\d+)%$/)) || (m = l.match(/^\+?(-?\d+)% to (Fire|Cold|Lightning|Chaos) Resistance$/))) { const [a, b] = /^\D/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; o[K[a]] += +b; }
    else if ((m = l.match(/^모든 원소 저항 \+?(-?\d+)%$/)) || (m = l.match(/^\+?(-?\d+)% to all Elemental Resistances$/))) { o.fire += +m[1]; o.cold += +m[1]; o.light += +m[1]; }
    else if ((m = l.match(/^(화염|냉기|번개|카오스) 및 (화염|냉기|번개|카오스) 저항 \+?(-?\d+)%$/))) { o[K[m[1]]] += +m[3]; o[K[m[2]]] += +m[3]; }
    else if ((m = l.match(/^\+?(-?\d+)% to (Fire|Cold|Lightning|Chaos) and (Fire|Cold|Lightning|Chaos) Resistances$/))) { o[K[m[2]]] += +m[1]; o[K[m[3]]] += +m[1]; }
  }
  return o;
}
// 무기 DPS·방어구 방어 수치: extended 값이 있으면 그것, 없으면 속성(properties)에서 계산
function nums(it) {
  const ex = it.extended || {}, o = {};
  const avg = v => { const m = String(v).match(/(\d+(?:\.\d+)?)\s*[-~]\s*(\d+(?:\.\d+)?)/); return m ? (+m[1] + +m[2]) / 2 : 0; };
  let ph = 0, el = 0, aps = 0;
  for (const p of it.properties || []) {
    const n = clean(p.name), vals = (p.values || []).map(v => v[0]);
    if (/물리 피해|Physical Damage/.test(n)) ph = vals.reduce((a, v) => a + avg(v), 0);
    else if (/(원소|화염|냉기|번개|카오스) 피해|(Elemental|Fire|Cold|Lightning|Chaos) Damage/.test(n)) el += vals.reduce((a, v) => a + avg(v), 0);
    else if (/초당 공격|Attacks per Second/.test(n)) aps = parseFloat(vals[0]) || 0;
    else if (/^방어도$|^Armour$/.test(n)) o.ar = parseInt(vals[0]) || 0;
    else if (/^회피|^Evasion/.test(n)) o.ev = parseInt(vals[0]) || 0;
    else if (/에너지 보호막|Energy Shield/.test(n)) o.es = parseInt(vals[0]) || 0;
  }
  if (aps) { o.pd = Math.round(ph * aps); o.ed = Math.round(el * aps); }
  if (ex.pdps) o.pd = Math.round(ex.pdps); if (ex.edps) o.ed = Math.round(ex.edps);
  if (ex.ar) o.ar = ex.ar; if (ex.ev) o.ev = ex.ev; if (ex.es) o.es = ex.es;
  return Object.keys(o).length ? o : null;
}
const mtOf = it => {
  const ex = it.extended || {}, H = (ex.hashes || {}).explicit || [], MD = (ex.mods || {}).explicit || [];
  return (it.explicitMods || []).map((em, i) => {
    // hashes 순서가 explicitMods 순서와 다를 수 있음(사용자: 치명타+물리 피해 혼합으로 잘못 나옴) → 스탯 번호로 짝을 찾음
    const hk = em && typeof em === 'object' && em.hash ? String(em.hash).replace(/^stat\./, '') : null;
    const h = (hk && H.find(x => x[0] === hk)) || (hk ? null : H[i]), idx = (h && h[1]) || [];
    // 카카오 거래소: 줄마다 그 줄을 만든 옵션(이름·티어 'P7'·범위)이 들어 있고, hashes 의 옵션 번호가 같으면 한 옵션(혼합 옵션: 물리 피해 % + 정확도 등)
    if (em && typeof em === 'object' && Array.isArray(em.mods)) {
      const mav = (m, key) => { const g = m.magnitudes || []; return g.length ? g.reduce((a, x) => a + (+x[key] || 0), 0) / g.length : null; };
      const ms = em.mods.map((m, k) => ({ i: m.name ? m.name + '|' + (m.tier || '') : idx[k] != null ? idx[k] : null /* 한 아이템에 같은 옵션(이름·티어)은 하나뿐 → 이름+티어가 같으면 한 옵션 */, t: m.tier || '', n: m.name || '', lo: mav(m, 'min'), hi: mav(m, 'max') })), one = em.mods.length === 1 ? em.mods[0] : null;
      const mg = (one && one.magnitudes) || [], av = k => mg.length ? mg.reduce((a, m) => a + (+m[k] || 0), 0) / mg.length : null;
      return { t: one ? one.tier || '' : '', s: String(em.hash || (h && h[0]) || '').replace(/^(stat\.)?explicit\./, ''), lo: av('min'), hi: av('max'), ms };
    }
    if (!h) return null;
    const md = MD[(h[1] || [])[0]]; if (!md) return null;
    const mg = (md.magnitudes || []).filter(m => m.hash === h[0]);
    const avg = k => mg.length ? mg.reduce((a, m) => a + (+m[k] || 0), 0) / mg.length : null;
    return { t: md.tier || '', s: String(h[0]).replace(/^explicit\./, ''), lo: avg('min'), hi: avg('max'), ms: idx.map(k => ({ i: k, t: (MD[k] || {}).tier || '', n: (MD[k] || {}).name || '' })) };
  });
};
const slim = r => {
  const it = r.item || {}, ls = r.listing || {};
  return {
    id: r.id, name: clean(it.name), type: clean(it.typeLine || it.baseType), num: nums(it), res: resOf([...(it.implicitMods || []), ...(it.explicitMods || []), ...(it.runeMods || []), ...(it.desecratedMods || []), ...(it.fracturedMods || [])].map(modText)), rarity: it.rarity || '', ilvl: it.ilvl, icon: it.icon,
    mods: [...(it.implicitMods || []).map(modText).map(t => '※ ' + t), ...(it.explicitMods || []).map(modText), ...(it.desecratedMods || []).map(modText), ...(it.fracturedMods || []).map(modText)].map(clean).filter(Boolean),
    so: (it.sockets || []).length, rune: (it.runeMods || []).map(modText).map(clean).filter(Boolean), // 홈(룬 소켓) 개수·박힌 룬 효과
    mt: mtOf(it), // 일반 옵션 줄마다 티어 정보(거래소 extended: 스탯 번호·그 티어의 범위·거래소 티어 글자)
    corrupted: !!it.corrupted,
    price: ls.price ? { amount: ls.price.amount, cur: ls.price.currency } : null,
    seller: ls.account && (ls.account.lastCharacterName || ls.account.name), acc: ls.account && ls.account.name, online: !!(ls.account && ls.account.online),
    whisper: ls.whisper || '', indexed: ls.indexed,
  };
};

// 디바인 시세: 화폐 거래(같은 거래소 API)에서 디바인 1개를 엑잘(·카오스) 몇 개에 파는지 앞쪽 매물 중간값
// have 를 내고 want 를 받는 매물들에서 'want 1개당 have 몇 개' 중간값 (앞쪽 10개)
async function pairRate(have, want) {
  const ex = await api('/exchange/poe2/' + encodeURIComponent(league), { query: { status: { option: 'online' }, have: [have], want: [want] }, sort: { have: 'asc' }, engine: 'new' });
  const R = [];
  Object.values(ex.result || {}).forEach(o => ((o && o.listing && o.listing.offers) || []).forEach(f => {
    const pay = f.exchange, get = f.item;
    if (pay && get && pay.currency === have && get.currency === want && get.amount > 0 && pay.amount > 0) R.push(pay.amount / get.amount);
  }));
  R.sort((a, b) => a - b);
  return R.length ? R[Math.floor(Math.min(R.length, 10) / 2)] : 0;
}
if (ARGS.rate) {
  let rate = 0;
  try { // 엑잘 시세 (디바인 1 = 엑잘 ○)
    rate = await pairRate('exalted', 'divine');
    if (rate) {
      send({ rate });
      if (ARGS.budget > 0 && ARGS.rules && !ARGS.rules.some(r => r.cur === 'exalted')) ARGS.rules.push({ cur: 'exalted', max: Math.floor(ARGS.budget * rate) });
    }
  } catch (e) { if (e.message === 'LOGIN') throw e; }
  let crate = 0, how = '', cerr = '';
  try { crate = await pairRate('chaos', 'divine'); how = 'chaos→divine'; } catch (e) { if (e.message === 'LOGIN') throw e; cerr = e.message; }
  if (!crate) try { const c = await pairRate('divine', 'chaos'); if (c) { crate = 1 / c; how = 'divine→chaos'; } } catch (e) { if (e.message === 'LOGIN') throw e; cerr = e.message; } // 반대 방향 매물(디바인 내고 카오스 받기)
  if (!crate && rate) try { const ec = await pairRate('exalted', 'chaos'); if (ec) { crate = rate / ec; how = 'exalted→chaos'; } } catch (e) { if (e.message === 'LOGIN') throw e; cerr = e.message; } // 엑잘 경유
  if (crate) {
    send({ crate, crateHow: how });
    if (ARGS.budget > 0 && ARGS.rules && !ARGS.rules.some(r => r.cur === 'chaos')) ARGS.rules.push({ cur: 'chaos', max: Math.floor(ARGS.budget * crate) });
  } else send({ crateErr: cerr || '매물 없음' });
}

// 공개 창고의 화폐 개수 (사용자 요청): 창고 탭을 공개(가격 붙여 판매 목록)로 두면 거래소에 '내 계정 매물'로 올라옴
// → 내 계정(trade_filters.account) + 신성한·엑잘티드·카오스 오브로 찾아 묶음 개수(stackSize)를 더함. 로그인 필요 없음.
if (ARGS.wallet && ARGS.wallet.account) {
  const T = { divine: '신성한 오브', exalted: '엑잘티드 오브', chaos: '카오스 오브' }, W = { at: Date.now(), tabs: {} };
  for (const [k, type] of Object.entries(T)) {
    const res = await api('/search/poe2/' + encodeURIComponent(league), { query: { status: { option: 'any' }, type, filters: { trade_filters: { filters: { account: { input: ARGS.wallet.account }, sale_type: { option: 'any' } } } } }, sort: { price: 'asc' } }); // sale_type any = 가격 안 붙인 공개 탭도 (기본값은 가격 붙인 것만)
    let n = 0; const ids = (res.result || []).slice(0, 200);
    for (let c = 0; c < ids.length; c += 10) {
      const f = await api('/fetch/' + ids.slice(c, c + 10).join(',') + '?query=' + encodeURIComponent(res.id) + '&realm=poe2');
      for (const r of f.result || []) if (r && r.item) { n += r.item.stackSize || 1; const t = (r.listing.stash && r.listing.stash.name) || ''; W.tabs[t] = 1; }
    }
    W[k] = n;
  }
  W.tabs = Object.keys(W.tabs);
  send({ wallet: W });
}
for (const job of ARGS.jobs) {
  let out = { key: job.key, total: 0, qid: null, items: [], err: null, step: null, at: Date.now() };
  const rules = ARGS.rules && ARGS.rules.length ? ARGS.rules : [null];
  for (let si = 0; si < job.steps.length; si++) {
    if (si) send({ step: si, try: 1 });
    const seen = new Set(), items = []; let total = 0, qid = null, err = null;
    for (const rule of rules) {
      try {
        const q = JSON.parse(JSON.stringify(job.steps[si]));
        q.query = q.query || {}; q.query.filters = q.query.filters || {};
        if (rule) q.query.filters.trade_filters = { filters: { price: { option: rule.cur, max: +rule.max } } };
        q.sort = q.sort && !q.sort.price ? q.sort : { price: 'asc' }; // 저항 많은 순 등 다른 정렬은 그대로
        let res;
        try { res = await api('/search/poe2/' + encodeURIComponent(league), q); }
        catch (e1) { // 거래소가 이 정렬을 모르면 가격 순으로 한 번 더
          if (q.sort.price || !/sort/i.test(e1.message || '')) throw e1;
          q.sort = { price: 'asc' }; out.sortFb = 1; res = await api('/search/poe2/' + encodeURIComponent(league), q);
        }
        total += res.total || 0; qid = qid || res.id;
        const ids = (res.result || []).slice(0, Math.min(30, job.per || ARGS.per || 5));
        for (let c = 0; c < ids.length; c += 10) { // 거래소 fetch 는 한 번에 10개까지
          const f = await api('/fetch/' + ids.slice(c, c + 10).join(',') + '?query=' + encodeURIComponent(res.id) + '&realm=poe2');
          for (const r of f.result || []) if (r && !seen.has(r.id)) { seen.add(r.id); items.push({ ...slim(r), qid: res.id }); }
        }
      } catch (e) {
        if (e.message === 'LOGIN') throw e;
        err = e.message;
      }
    }
    if (job.merge) { // 조합 찾기: 단계마다 다른 저항 조건으로 찾은 매물을 모두 합침
      const prev = out.items || []; const ids = new Set(prev.map(x => x.id));
      out = { key: job.key, total: (out.total || 0) + total, qid: out.qid || qid, items: [...prev, ...items.filter(x => !ids.has(x.id))], err: out.err || err, step: null, at: Date.now(), merge: 1 };
      continue;
    }
    out = { key: job.key, total, qid, items, err, sortFb: out.sortFb, step: job.steps.length > 1 ? si : null, at: Date.now() };
    if (items.length) break;
  }
  send(out);
}
return { league };
