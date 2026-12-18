// 폰 앱의 숨은 브라우저가 mobalytics.gg 아틀라스 트리 가이드 페이지(/poe-2/atlas-trees/… 또는 /poe-2/profile/<작성자>/atlas-trees/…) 안에서 실행하는 수집 스크립트 (async 함수 본문).
// 페이지에 이미 들어 있는 데이터(__PRELOADED_STATE__)를 그대로 읽음 — 같은 주소를 다시 요청하지 않음.
// ARGS = { url: 이 페이지 주소 }
// 돌려주는 값: { url, title, author, updated, fetched, variants: [{ id, title, note, trees: { main: [노드 번호…], Abyss: […], … }, picks: { 노드 번호: '선택지 영어 이름' } }] }
// 노드 번호는 poe.ninja 아틀라스 트리(atlas.json)의 노드 번호와 같음. 한글 변환은 웹이 함.
const TREE = { mainTree: '', abyssalTree: 'Abyss', breachTree: 'Breach', deliriumTree: 'Delirium', expeditionTree: 'Expedition', ritualTree: 'Ritual', incursionTree: 'Incursion' };
const note = n => !n ? '' : n.type === 'static-data-widget' ? `{{${n.groupId || ''}|${n.id || ''}|${String(n.label || n.id || '').replace(/[|{}]/g, '')}}}` : n.type === 'linebreak' ? '\n' : (n.text || '') + (n.children || []).map(note).join('') + (['paragraph', 'listitem', 'heading'].includes(n.type) ? '\n' : '');
const noteOf = v => { const r = v && v.value && v.value.root; return r ? note(r).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : ''; };
const num = s => String(s || '').replace(/^node-/, '');

for (let i = 0; i < 40 && !window.__PRELOADED_STATE__; i++) await new Promise(r => setTimeout(r, 500));
if (!window.__PRELOADED_STATE__) throw new Error('페이지에 아틀라스 데이터가 없어요 (제목: ' + document.title + ')');
let d = null;
for (const q of window.__PRELOADED_STATE__.poe2State.apollo.graphqlV2.queries) {
  try { const D = q.state.data[0].game.documents; const x = (D.userGeneratedDocumentBySlugifiedName || D.userGeneratedDocumentBySlug || {}).data; if (x) d = x; } catch (e) { }
}
if (!d || !d.data || !d.data.buildVariants) throw new Error('아틀라스 트리 데이터를 못 찾았어요: ' + ARGS.url);
const W = new Map(d.content.map(c => [c.id, c]));
const cv = d.content.find(c => c.__typename === 'NgfDocumentCmWidgetContentVariantsV1');
const meta = {};
(cv ? cv.data.childrenVariants : []).forEach(v => {
  let n = '';
  for (const id of v.childrenIds || []) { const w = W.get(id); if (w && w.data && w.data.descriptionPoe2AtlasTree) n += noteOf(w.data.descriptionPoe2AtlasTree); }
  meta[v.id] = { title: String(v.title || v.id).replace(/\s+/g, ' ').trim(), note: n };
});
const variants = d.data.buildVariants.values.filter(v => v.atlasTree).map(v => {
  const A = v.atlasTree, trees = {}, picks = {};
  for (const [k, sub] of Object.entries(TREE)) { const s = A[k] && A[k].selectedSlugs; if (s && s.length) trees[sub || 'main'] = s.map(num); }
  (A.keystoneNodes || []).forEach(x => { if (x.nodeSlug && x.selectionName) picks[num(x.nodeSlug)] = x.selectionName; });
  const m = meta[v.id] || {};
  return { id: v.id, title: m.title || v.id, ...(m.note ? { note: m.note } : {}), trees, picks };
}).filter(v => Object.keys(v.trees).length);
// 변형 순서는 가이드 화면 순서대로
const order = cv ? cv.data.childrenVariants.map(v => v.id) : [];
variants.sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
const hd = d.content.find(c => c.__typename === 'NgfDocumentUgWidgetHeaderV1');
return { url: ARGS.url, title: (d.data.name || (hd && hd.data && hd.data.title) || document.title).trim(), author: d.author && (d.author.name || d.author.displayName) || '', likes: d.favorites && (d.favorites.favoritesCount || d.favorites.count) || 0, updated: d.updatedAt, fetched: new Date().toISOString(), variants };
