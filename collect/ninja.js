// 폰 앱의 숨은 브라우저가 poe.ninja 페이지 안에서 실행하는 수집 스크립트 (async 함수 본문).
// 사이트가 페이지를 열 때와 같은 경로: 리그 목록 → 리그 페이지의 데이터 버전 → 빌드 검색(protobuf) → 이름 사전.
// ARGS = { season: true }                       → 시즌 전체: { fetched, league, leagueUrl, total, dims: { class, weaponmode, skills(주 스킬 전체) } }
// ARGS = { cls: 'Infiltrator', skill: 'Shrapnel Trap' } → 이 빌드: { fetched, league, leagueUrl, infil: 이 전직, trap: 이 전직 + 주 스킬 (상위 100명 포함) }
// 원본(영어) 그대로, 한글 변환은 웹(tr.js)이 함
const NOW = new Date().toISOString();
const get = async (u, bin) => { const r = await fetch(u, { credentials: 'include' }); if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return bin ? new Uint8Array(await r.arrayBuffer()) : r.text(); };

function raw(buf) {
  const out = []; let p = 0;
  const v = () => { let r = 0, s = 0, b; do { b = buf[p++]; r += (b & 127) * Math.pow(2, s); s += 7; } while (b & 128); return r; };
  while (p < buf.length) {
    const key = v(), f = Math.floor(key / 8), w = key & 7;
    if (w === 0) out.push([f, v()]);
    else if (w === 2) { const L = v(); out.push([f, buf.subarray(p, p + L)]); p += L; }
    else if (w === 5) p += 4; else if (w === 1) p += 8; else throw new Error('wire type ' + w);
  }
  return out;
}
function packed(buf) { const out = []; let p = 0; while (p < buf.length) { let r = 0, s = 0, b; do { b = buf[p++]; r += (b & 127) * Math.pow(2, s); s += 7; } while (b & 128); out.push(r); } return out; }
const td = new TextDecoder(), str = b => td.decode(b);
const first = (l, f, d) => { const x = l.find(y => y[0] === f); return x ? x[1] : d; };

const dcache = {};
async function ndic(h) {
  if (dcache[h]) return dcache[h];
  const b = await get('/api/lookup/poe2/builds/dictionary/' + h, true);
  const n = new DataView(b.buffer).getUint32(12, true);
  for (let p = 16; p < b.length - n; p++) {
    let s = 0, ok = true;
    for (let i = 0; i < n; i++) { const x = b[p + i]; if (x < 1 || x > 120) { ok = false; break; } s += x; }
    if (ok && p + n + s <= b.length && b.length - (p + n + s) < 64) {
      const out = []; let q = p + n;
      for (let i = 0; i < n; i++) { out.push(str(b.subarray(q, q + b[p + i]))); q += b[p + i]; }
      return (dcache[h] = out);
    }
  }
  throw new Error('사전 형식을 못 읽음: ' + h);
}

async function meta(url, topN, dimN) {
  const top = raw(first(raw(await get(url, true)), 1));
  const total = first(top, 1);
  const dh = {}; top.filter(x => x[0] === 6).forEach(x => { const r = raw(x[1]); dh[str(first(r, 1))] = str(first(r, 2)); });
  const dims = {};
  for (const x of top.filter(x => x[0] === 2)) {
    const r = raw(x[1]); const name = str(first(r, 1)), D = await ndic(dh[str(first(r, 2))]);
    dims[name] = r.filter(y => y[0] === 3).map(y => { const e = raw(y[1]); const id = first(e, 1, 0), c = first(e, 2, 0); return [D[id] !== undefined ? D[id] : id, +(c * 100 / total).toFixed(1)]; }).sort((a, b) => b[1] - a[1]).slice(0, dimN);
  }
  const cols = {}; top.filter(x => x[0] === 12).forEach(x => { const r = raw(x[1]); cols[str(first(r, 1))] = r; });
  const sv = n => cols[n] ? cols[n].filter(y => y[0] === 7).map(y => str(y[1])) : [];
  const nv = n => { const p = cols[n] && first(cols[n], 6); return p ? packed(p) : []; };
  const lists = n => cols[n] ? cols[n].filter(y => y[0] === 9).map(y => { const p = first(raw(y[1]), 1); return p ? packed(p) : []; }) : [];
  const gd = await ndic(dh.gem), cd = await ndic(dh['class']), kd = dh.keypassive ? await ndic(dh.keypassive) : null;
  const names = sv('name'), acc = sv('account'), lvl = nv('level'), life = nv('life'), es = nv('energyshield'), ehp = sv('ehp__str'), dps = sv('dps.total'), cls = nv('class'), sk = lists('skills'), kp = lists('keypassives');
  const chars = names.slice(0, topN).map((n, i) => ({ n, a: acc[i], c: cd[cls[i]], l: lvl[i], life: life[i], es: es[i], ehp: ehp[i], dps: dps[i] || '', sk: (sk[i] || []).map(id => gd[id]), kp: (kp[i] || []).map(id => kd ? kd[id] : id) }));
  return { total, dims, chars };
}

const idx = JSON.parse(await get('/poe2/api/data/index-state'));
const lg = idx.buildLeagues.find(l => l.indexed && !l.hardcore && !l.isPrivate);
const html = (await get('/poe2/builds/' + lg.url)).replace(/&quot;/g, '"');
const ver = (html.match(/"version":\[0,"([0-9a-f]{64})"\]/) || [])[1];
const snap = (html.match(/"snapshotName":\[0,"([^"]+)"\]/) || [])[1];
if (!ver || !snap) throw new Error('리그 페이지에서 데이터 버전을 못 찾음');
const base = '/api/protected/poe2/builds/' + ver + '/search', ov = 'overview=' + snap;
if (ARGS.season) {
  const a = await meta(base + '?' + ov, 0, 400);
  return { fetched: NOW, league: lg.name, leagueUrl: lg.url, total: a.total, dims: { class: a.dims['class'], weaponmode: a.dims.weaponmode.slice(0, 40), skills: a.dims.skills } };
}
const c = 'class=' + encodeURIComponent(ARGS.cls);
const trap = await meta(base + '?' + c + '&skills=' + encodeURIComponent(ARGS.skill) + '&' + ov, 100, 30);
const infil = await meta(base + '?' + c + '&' + ov, 0, 12);
return {
  fetched: NOW, league: lg.name, leagueUrl: lg.url, cls: ARGS.cls, skill: ARGS.skill,
  infil: { total: infil.total, dims: { weaponmode: infil.dims.weaponmode, skills: infil.dims.skills } },
  trap,
};
