// 폰 앱의 숨은 브라우저가 mobalytics.gg 빌드 목록 페이지(/poe-2/builds) 안에서 실행하는 수집 스크립트 (async 함수 본문).
// 사이트가 '더 보기'를 누를 때 쓰는 목록 요청과 같은 방식으로, 이번 패치의 추천(검증·제작자) 빌드를 즐겨찾기 순(TOP)으로 전부 받음.
// ARGS = { patch: '1-0-cow' }  (없으면 페이지에 걸린 패치 태그를 씀)
// 돌려주는 값: { fetched, patch, docs: [{ url, name, author, fav, updated, cls, clsName, asc, ascName, types: [...], cands: [[젬 slug, 이름, 점수]...] }] }
// 주 스킬은 웹이 cands 와 poe.ninja 의 시즌 주 스킬 목록을 같이 보고 정함
const Q = `query Poe2StFilterDocumentContentQuery($input: Poe2StructDocumentInputBySlug!) { game: poe2 { documents { structDocumentBySlug(input: $input) { error data { content: contentV2 { __typename ... on NgfDocumentStWidgetDocumentsDiscoveryV1 { id data { discovery { tags { groupSlug slug } items { error pageInfo { hasMoreItems cursor total } documents { slugifiedName featured { status slug } author { name } tags { data { groupSlug slug name } } favorites { favoritesCount } updatedAt data { name ... on Poe2UserGeneratedDocumentData { buildVariants { values { id skillGems { gems { activeSkill { gemSlug name } } } } } } } } } } } } } } } } } }`;
const post = async input => {
  const r = await fetch('/api/poe-2/v1/graphql/query', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operationName: 'Poe2StFilterDocumentContentQuery', query: Q, variables: { input } }) });
  if (!r.ok) throw new Error('목록 요청 HTTP ' + r.status);
  const j = await r.json();
  if (j.errors) throw new Error('목록 요청 오류: ' + (j.errors[0] && j.errors[0].message));
  return j.data.game.documents.structDocumentBySlug.data.content.find(c => c.__typename === 'NgfDocumentStWidgetDocumentsDiscoveryV1');
};
// 목록 위젯 찾기 (페이지 구성에서)
const first = await post({ slug: 'builds' });
if (!first) throw new Error('빌드 목록 위젯을 못 찾음');
const patch = ARGS.patch || ((first.data.discovery.tags || []).find(t => t.groupSlug === 'patch') || {}).slug;
const tags = patch ? [{ groupSlug: 'patch', slug: patch }] : null;
const raw = []; let cursor = null;
for (let p = 0; p < 40; p++) {
  const w = await post({ slug: 'builds', widgetsOverride: [{ widgetID: first.id, NgfDocumentStWidgetDocumentsDiscoveryV1: { name: null, sortBy: 'TOP', publishedTimeframe: null, tags, cursor } }] });
  const it = w.data.discovery.items;
  raw.push(...it.documents);
  if (!it.pageInfo.hasMoreItems) break;
  cursor = it.pageInfo.cursor;
  await new Promise(r => setTimeout(r, 250));
}
const tag = (d, g) => d.tags.data.filter(t => t.groupSlug === g);
const docs = raw.map(d => {
  const vs = (d.data.buildVariants && d.data.buildVariants.values) || [];
  // 주 스킬: ① 가이드 제목에 이름이 그대로 들어 있는 스킬 ② 구간마다 첫 번째 스킬 젬으로 가장 자주 나온 스킬
  const title = (d.data.name || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
  const score = {}, names = {};
  vs.forEach(v => ((v.skillGems && v.skillGems.gems) || []).forEach((g, i) => { const a = g.activeSkill; if (!a || !a.gemSlug) return; names[a.gemSlug] = a.name; score[a.gemSlug] = (score[a.gemSlug] || 0) + (i === 0 ? 1 : i < 3 ? 0.2 : 0); }));
  for (const [s, n] of Object.entries(names)) {
    const w = String(n).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim();
    if (w && (' ' + title + ' ').includes(' ' + w + ' ')) score[s] += vs.length * 2 + w.length / 10;
  }
  const cands = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s, v]) => [s, names[s], Math.round(v * 10) / 10]);
  const skills = []; const seen = new Set();
  vs.slice().reverse().forEach(v => ((v.skillGems && v.skillGems.gems) || []).forEach(g => { const a = g.activeSkill; if (a && a.gemSlug && !seen.has(a.gemSlug)) { seen.add(a.gemSlug); skills.push([a.gemSlug, a.name]); } }));
  const c = tag(d, 'class')[0] || {}, a = tag(d, 'ascendancy')[0] || {};
  const slug = (d.featured && d.featured.slug) || d.slugifiedName;
  return {
    url: 'https://mobalytics.gg/poe-2/builds/' + slug, name: d.data.name, author: d.author && d.author.name, fav: (d.favorites && d.favorites.favoritesCount) || 0, updated: d.updatedAt,
    cls: c.slug, clsName: c.name, asc: a.slug, ascName: a.name, types: tag(d, 'build-type').map(t => t.slug.replace(/-type$/, '')),
    cands, skills: skills.slice(0, 8),
  };
}).filter(d => d.asc && d.cands.length);
return { fetched: new Date().toISOString(), patch, docs };
