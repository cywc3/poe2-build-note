// 폰 앱의 숨은 브라우저가 mobalytics.gg 페이지 안에서 실행하는 수집 스크립트 (async 함수 본문).
// 앱이 연 빌드 페이지에 이미 들어 있는 데이터(__PRELOADED_STATE__)를 그대로 읽음 — 같은 주소를 다시 요청하지 않음.
// ARGS = { url: 이 페이지 주소, known: [이미 가진 아이콘 경로...] }
// 돌려주는 값: { builds: [빌드 1개], icons: { '~경로': dataURL } }  — 원본(영어) 그대로, 한글 변환은 웹(tr.js)이 함
const CDN = 'https://cdn.mobalytics.gg/assets/poe-2/images/game/';
const ic = u => u ? u.replace(CDN, '~') : u;
const txt = n => !n ? '' : n.type === 'linebreak' ? '\n' : (n.text || '') + (n.children || []).map(txt).join('') + (['paragraph', 'listitem', 'heading'].includes(n.type) ? '\n' : '');
// 가이드 원문 메모: 글 안의 젬·아이템 칸은 {{분류|id|영어 이름}} 표시로 남김 (웹이 한글판 이름으로 바꿈)
const note = n => !n ? '' : n.type === 'static-data-widget' ? `{{${n.groupId || ''}|${n.id || ''}|${String(n.label || n.id || '').replace(/[|{}]/g, '')}}}` : n.type === 'linebreak' ? '\n' : (n.text || '') + (n.children || []).map(note).join('') + (['paragraph', 'listitem', 'heading'].includes(n.type) ? '\n' : '');
const noteOf = v => { const r = v && v.value && v.value.root; return r ? note(r).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : ''; };
const NOW = new Date().toISOString();

function extract(state, url) {
  let d = null;
  for (const q of state.poe2State.apollo.graphqlV2.queries) {
    try { const D = q.state.data[0].game.documents; const x = (D.userGeneratedDocumentBySlugifiedName || D.userGeneratedDocumentBySlug || {}).data; if (x) d = x; } catch (e) { }
  }
  if (!d) throw new Error('빌드 데이터 없음: ' + url);
  const cv = d.content.find(c => c.__typename === 'NgfDocumentCmWidgetContentVariantsV1');
  const titles = {}, descs = {}, notes = {};
  const W = new Map(d.content.map(c => [c.id, c]));
  (cv ? cv.data.childrenVariants : []).forEach(v => {
    const N = {};
    for (const id of v.childrenIds || []) { const w = W.get(id); if (!w || !w.data) continue;
      const k = /Equipment/.test(w.__typename) ? 'gear' : /SkillGems/.test(w.__typename) ? 'gems' : /PassiveTree/.test(w.__typename) ? 'tree' : null;
      const t = k && noteOf(w.data.descriptionPoeEquipment || w.data.descriptionPoeSkillGems || w.data.descriptionPoe2PassiveTree);
      if (t) N[k] = t; }
    notes[v.id] = N; titles[v.id] = v.title.replace(/\s+/g, ' ').trim(); const dv = v.description && v.description.value; descs[v.id] = dv ? txt(dv.root).trim() : ''; });
  const tq = c => { try { const q = c.poe2TradeRequest && c.poe2TradeRequest.query; return q ? JSON.parse(q) : undefined; } catch (e) { return undefined; } };
  // q: 가이드가 정한 이 칸의 거래소 검색 조건 (필수 옵션·최소 수치)
  const item = ci => ci && ci.commonItem ? { n: ci.commonItem.name, ...(ci.commonItem.isUnique ? { u: true } : {}), i: ic(ci.commonItem.iconURL), m: (ci.commonItem.explicitDescriptions || []).map(e => (e.mustHave ? '!' : '') + e.description), ...(tq(ci.commonItem) ? { q: tq(ci.commonItem) } : {}) } : null;
  const slot = x => { if (!x) return null; if (x.commonItem) return item(x); if ('set1' in x || 'set2' in x || 'set3' in x) { const o = { set1: item(x.set1), set2: item(x.set2) }; if (x.set3) o.set3 = item(x.set3); return o; } /* set3: 마스터 앳 암즈 무기 III 세트 */ return null; };
  const variants = d.data.buildVariants.values.map(v => {
    const eq = {};
    for (const k of Object.keys(v.equipment || {})) { if (k === 'priorityList' || k === 'chakras') continue; const s = slot(v.equipment[k]); if (s) eq[k] = s; }
    const gems = ((v.skillGems && v.skillGems.gems) || []).map(g => { const a = g.activeSkill || {}; const e = { slug: a.gemSlug, n: a.name, i: ic(a.gemIconURL), si: ic(a.iconURL), sup: (g.subSkills || []).map(s => [s.gemSlug, ic(s.iconURL)]) }; if (g.weaponSet) e.ws = g.weaponSet; return e; });
    const tree = {};
    for (const [k, t] of Object.entries(v.passiveTree || {})) {
      if (t && !Array.isArray(t) && t.selectedSlugs != null) tree[k] = { nodes: t.selectedSlugs.map(s => +String(s).replace('node-', '')), pri: (t.priorityList || []).map(p => [+String(p.slug).replace('node-', ''), p.name, p.type, ic(p.iconURL)]) };
      else if (t != null && JSON.stringify(t) !== '[]' && JSON.stringify(t) !== '{}') tree[k] = t;
    }
    return { id: v.id, title: titles[v.id] || v.id, ...(descs[v.id] ? { desc: descs[v.id] } : {}), ...(notes[v.id] && Object.keys(notes[v.id]).length ? { notes: notes[v.id] } : {}), eq, gems, req: v.skillGems && v.skillGems.gemRequirements, tree };
  });
  const rich = d.content.filter(c => /RichText/.test(c.__typename)).map(c => { const v = c.data.simplifiedContent || c.data.content || c.data.contentV2; const r = v && (v.value !== undefined ? v.value : v); return { t: c.data.title, x: r && r.root ? txt(r.root).trim() : '' }; }).filter(x => x.x);
  return { id: d.id, slug: d.slugifiedName, name: d.data.name, author: d.author.name, updated: d.updatedAt, fav: d.favorites && d.favorites.favoritesCount, tags: d.tags.data.map(t => t.groupSlug + ':' + t.name), variants, rich, url, fetched: NOW,
    // 퀘스트 보상(가이드가 고른 선택지): 액트·퀘스트·지역·보상 (영어 원문, 웹이 한글판으로 바꿈)
    quests: ((d.data.questRewards && d.data.questRewards.quests) || []).filter(q => q && q.quest && q.reward).map(q => ({ s: q.quest.slug, act: q.quest.act, q: q.quest.name, a: q.quest.area, n: (q.quest.rewards || []).length, r: q.reward.bakedDescription || (q.reward.modifiers || []).join(', ') })) };
}

async function icon(p) {
  const b = await fetch(CDN + p.slice(1)).then(r => r.blob());
  const bm = await createImageBitmap(b);
  const s = Math.min(1, 72 / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s));
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.85);
}

for (let i = 0; i < 40 && !window.__PRELOADED_STATE__; i++) await new Promise(r => setTimeout(r, 500));
if (!window.__PRELOADED_STATE__) throw new Error('페이지에 빌드 데이터가 없어요 (제목: ' + document.title + ')');
const builds = [extract(window.__PRELOADED_STATE__, ARGS.url)];
const known = new Set(ARGS.known || []);
const need = new Set(); JSON.stringify(builds).replace(/"(~[^"]+)"/g, (_, p) => { if (!known.has(p)) need.add(p); return ''; });
const icons = {};
await Promise.all([...need].map(async p => { try { icons[p] = await icon(p); } catch (e) { } }));
return { builds, icons };
