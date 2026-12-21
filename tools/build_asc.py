"""링크 빌드(PoB·poe.ninja 캐릭터)용 노드 사전 asc.json 만들기.
원본: tools/raw/ko.json 의 tree (poe.ninja 패시브 트리). tree.json 은 전직 노드를 빼고 만들어서, 전직 노드·주요/핵심 노드 이름(영어)을 따로 둠.
asc.json = { nodes: { 번호: [영어 이름, 전직 이름(전직 노드만, 아니면 ''), 종류(0 일반·1 주요·2 핵심)] }, cls: { 전직 이름: 기본 직업 이름 } }
일반 노드는 전직 노드만 넣음(주요 노드 목록·전직 판별용)."""
import json, os
here = os.path.dirname(__file__)
T = json.load(open(os.path.join(here, 'raw', 'ko.json')))['tree']
nodes = {}
for k, n in T['nodes'].items():
    a = n.get('ascendancyName') or ''
    t = 2 if n.get('isKeystone') else 1 if n.get('isNotable') else 0
    if not a and t == 0: continue
    if not n.get('name'): continue
    nodes[k] = [n['name'], a, t]
cls = {}
for c in (T['classes'] if isinstance(T['classes'], list) else T['classes'].values()):
    for a in c.get('ascendancies', []): cls[a['name']] = c.get('baseClassName') or c['name']
json.dump({'nodes': nodes, 'cls': cls}, open(os.path.join(here, '..', 'asc.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(nodes), '노드', len(cls), '전직')
