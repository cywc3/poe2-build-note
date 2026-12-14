// 폰 앱의 숨은 브라우저가 mobalytics.gg 빌드 목록 페이지(/poe-2/builds) 안에서 실행하는 수집 스크립트 (async 함수 본문).
// 사이트가 '더 보기'를 누를 때 쓰는 목록 요청과 같은 방식으로, 이번 패치의 소개 빌드를 직업마다 좋아요 순(TOP)으로 전부 받음.
// ARGS = { patch: '1-0-cow', classes: [...] }  (없으면 기본값)
// 돌려주는 값: { fetched, patch, docs: [{ url, name, author, fav, updated, cls, clsName, asc, ascName, types: [...], cands: [[젬 slug, 이름, 점수]...] }] }
// 주 스킬은 웹이 cands 와 poe.ninja 의 시즌 주 스킬 목록을 같이 보고 정함
const Q = `query Poe2StFilterDocumentContentQuery($input: Poe2StructDocumentInputBySlug!) { game: poe2 { documents { structDocumentBySlug(input: $input) { error data { content: contentV2 { __typename ... on NgfDocumentStWidgetDocumentsDiscoveryV1 { id data { discovery { tags { groupSlug slug } items { error pageInfo { hasMoreItems cursor total } documents { slugifiedName featured { status slug } author { name } tags { data { groupSlug slug name } } favorites { favoritesCount } updatedAt data { name ... on Poe2UserGeneratedDocumentData { buildVariants { values { id skillGems { gems { activeSkill { gemSlug name } subSkills { gemSlug } } } } } } } } } } } } } } } } } }`;
const post = async input => {
  const r = await fetch('/api/poe-2/v1/graphql/query', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operationName: 'Poe2StFilterDocumentContentQuery', query: Q, variables: { input } }) });
  if (!r.ok) throw new Error('목록 요청 HTTP ' + r.status);
  const j = await r.json();
  if (j.errors) throw new Error('목록 요청 오류: ' + (j.errors[0] && j.errors[0].message));
  return j.data.game.documents.structDocumentBySlug.data.content.find(c => c.__typename === 'NgfDocumentStWidgetDocumentsDiscoveryV1');
};
// 직업별 빌드 페이지(예: /poe-2/duelist-builds)의 목록 위젯은 그 직업의 소개(featured) 빌드를 검증 여부와 상관없이 좋아요 순으로 보여줌
// (/poe-2/builds 는 '전문가 검증'만, 그래서 인기 크리에이터 빌드가 빠짐) → 이 위젯에 직업만 바꿔 넣어 직업마다 전부 받음
const CLASSES = ARGS.classes || ['warrior', 'ranger', 'huntress', 'witch', 'sorceress', 'mercenary', 'monk', 'druid', 'duelist', 'shadow'];
const first = await post({ slug: 'duelist-builds' });
if (!first) throw new Error('빌드 목록 위젯을 못 찾음');
const patch = ARGS.patch || '1-0-cow';
const raw = []; const seen = new Set();
for (const cls of CLASSES) {
  let cursor = null;
  for (let p = 0; p < 20; p++) {
    const w = await post({ slug: 'duelist-builds', widgetsOverride: [{ widgetID: first.id, NgfDocumentStWidgetDocumentsDiscoveryV1: { name: null, sortBy: 'TOP', publishedTimeframe: null, tags: [{ groupSlug: 'patch', slug: patch }, { groupSlug: 'class', slug: cls }], cursor } }] });
    const it = w.data.discovery.items;
    for (const d of it.documents) { const k = (d.featured && d.featured.slug) || d.slugifiedName; if (!seen.has(k)) { seen.add(k); raw.push(d); } }
    if (!it.pageInfo.hasMoreItems) break;
    cursor = it.pageInfo.cursor;
    await new Promise(r => setTimeout(r, 250));
  }
}
const tag = (d, g) => d.tags.data.filter(t => t.groupSlug === g);
const docs = raw.map(d => {
  const vs = (d.data.buildVariants && d.data.buildVariants.values) || [];
  // 주 스킬: ① 가이드 제목에 이름이 그대로 들어 있는 스킬 ② 구간마다 보조 젬이 가장 많이 붙은 스킬 (뒤 구간일수록 가중) ③ 첫 칸 스킬 약간
  const title = (d.data.name || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ');
  const score = {}, names = {}, n = vs.length;
  vs.forEach((v, vi) => {
    const gems = ((v.skillGems && v.skillGems.gems) || []).filter(g => g.activeSkill && g.activeSkill.gemSlug);
    const w = 1 + vi / Math.max(1, n - 1), mx = Math.max(0, ...gems.map(g => (g.subSkills || []).length));
    gems.forEach((g, i) => { const a = g.activeSkill, k = (g.subSkills || []).length; names[a.gemSlug] = a.name; score[a.gemSlug] = (score[a.gemSlug] || 0) + (i === 0 ? 0.3 : 0) + (mx >= 2 && k === mx ? w : 0) + k * 0.05 * w; });
  });
  for (const [s, nm] of Object.entries(names)) {
    const w = String(nm).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim();
    if (w && (' ' + title + ' ').includes(' ' + w + ' ')) score[s] += n * 2 + w.length / 10;
  }
  const cands = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s, v]) => [s, names[s], Math.round(v * 10) / 10]);
  const skills = []; const seen = new Set();
  vs.slice().reverse().forEach(v => ((v.skillGems && v.skillGems.gems) || []).forEach(g => { const a = g.activeSkill; if (a && a.gemSlug && !seen.has(a.gemSlug)) { seen.add(a.gemSlug); skills.push([a.gemSlug, a.name]); } }));
  const c = tag(d, 'class')[0] || {}, a = tag(d, 'ascendancy')[0] || {};
  const slug = (d.featured && d.featured.slug) || d.slugifiedName;
  return {
    url: 'https://mobalytics.gg/poe-2/builds/' + slug, name: d.data.name, author: d.author && d.author.name, fav: (d.favorites && d.favorites.favoritesCount) || 0, updated: d.updatedAt,
    cls: c.slug, clsName: c.name, asc: a.slug, ascName: a.name, types: tag(d, 'build-type').map(t => t.slug.replace(/-type$/, '')),
    // 검증: expert(전문가 검증) · creator(크리에이터) · 없음
    ver: (tag(d, 'vefified')[0] || {}).slug ? tag(d, 'vefified')[0].slug.replace(/-verification$/, '') : '',
    cands, skills: skills.slice(0, 8),
  };
}).filter(d => d.asc && d.cands.length);
return { fetched: new Date().toISOString(), patch, docs };
