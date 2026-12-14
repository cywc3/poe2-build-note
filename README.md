# POE2 빌드 노트

Path of Exile 2 개인용 빌드 도우미 웹앱. GitHub Pages + 안드로이드 앱(사이트를 띄우는 껍데기).

- **빌드 가이드**: 고른 빌드의 가장 인기 있는(mobalytics 즐겨찾기 기준) 스타터·엔드게임 가이드를
  레벨 구간별로 — 장비(옵션 ★필수 표시), 스킬 젬·보조 젬, 패시브 우선순위, 전직 노드 순서.
  젬을 누르면 장착/미장착 토글, 구간마다 장착 현황 %. 이전 구간에 없던 젬은 `신규`.
- **거래소**: 지금 레벨 구간의 장비 칸마다 가이드가 정한 조건(필수 옵션·최소 수치)으로 카카오 거래소(한국 서버)를 검색.
  가격 조건은 직접(예: 엑잘 5 이하 / 디바인 1 이하, 여러 개면 '또는'). 폰 앱에서는 결과가 칸마다 바로 나오고(귓속말 복사),
  PC에서는 '거래소에서 열기'로 그 조건의 검색 화면을 엶. 앱 안 검색은 앱의 '카카오 거래소 로그인' 창에서 직접 로그인·사람 확인을 해 둔 상태로만 동작.
- **시즌 메타**: poe.ninja 기준 전체 전직 분포, 같은 전직의 무기 구성, 같은 빌드 상위권의
  스킬·보조 젬·스피릿 스킬·고유 아이템·전직 노드 사용률, 가이드 vs 상위권 비교, 레벨 상위 100명.
- **내 캐릭터**: poe.ninja의 내 캐릭터(계정·캐릭터 선택)를 받아 지금 레벨에 맞는 가이드 구간과 비교 —
  스킬·보조 젬, 패시브(주요 노드·전직 노드 순서), 장비 옵션이 어디까지 적용됐는지와 **지금 할 일**(급한 순서).
  `↻ 닌자 새로고침`은 poe.ninja의 '캐릭터 새로고침'을 누른 것과 같아요 (앱의 `poe.ninja 로그인`으로 한 번 로그인해 둬야 함, 안 돼 있으면 poe.ninja에 있던 마지막 데이터로 비교).
  `빌드 가이드 탭 장착 표시를 내 캐릭터로 맞추기`로 가이드 탭의 젬 토글을 한 번에 맞출 수 있어요. 토큰이 있으면 `char.json`으로 올려 PC에서도 보여요.
- 명칭은 전부 **한글판 이름** (poe.ninja 한국어판 사전 기준).

지금 들어 있는 빌드: 쉐도우 인필트레이터 · 덫 (Fubgun 레벨링 + 엔드게임 가이드).

## 주소
- 웹: https://cywc3.github.io/poe2-build-note/
- 안드로이드 앱: [Releases](https://github.com/cywc3/poe2-build-note/releases/latest)의 `poe2note.apk`

## 앱 업데이트
- 웹(index.html 등)을 고치면 Pages에 바로 반영 → 앱도 그대로 바뀜(앱은 사이트를 띄우기만 함).
- `android/` 를 고치면 Actions가 APK를 만들어 Releases에 `app-v1.0.N`으로 올림.
  앱을 열면 최신 Release를 확인해 새 버전 알림 → `설치`를 누르면 앱 안에서 받아 바로 설치.

## 처음 설정 (한 번만)
1. **Settings → Secrets and variables → Actions → New repository secret** 두 개
   - `ANDROID_KEYSTORE_B64` : 서명 키 파일(base64)
   - `ANDROID_KEYSTORE_PASSWORD` : 서명 키 비밀번호
   (같은 키로 서명해야 다음 버전을 덮어 설치할 수 있어요. 키는 저장소에 넣지 않아요)
2. **Settings → Pages → Deploy from a branch → `main` / root** → Save
3. **Actions → 안드로이드 앱 빌드 → Run workflow** 로 첫 APK 만들기 → Releases에서 폰으로 받아 설치

## 데이터 갱신 (자동)
GitHub 서버에서는 두 사이트가 403으로 막혀서, **폰 앱이 직접** 받아 와요. PC·Claude 필요 없음.
- 앱을 열 때 데이터가 20시간 넘게 지났으면 자동으로, 또는 위 **↻ 새로고침**을 누르면 바로 받음
- 앱 안의 안 보이는 브라우저 창이 mobalytics·poe.ninja를 실제로 열고, `collect/*.js`를 그 페이지 안에서 실행
  (mobalytics: 페이지에 박힌 빌드 데이터 / poe.ninja: 리그 페이지의 데이터 버전 → 빌드 검색(protobuf) → 이름 사전)
- 받은 원본(영어)은 `tr.js`가 `dict.json`으로 한글판 명칭으로 바꿔 보여줌
- 앱의 ⚙에 GitHub 토큰(이 저장소 Contents 읽기·쓰기만)을 넣어 두면 `data.json`을 저장소에 올려서 PC 웹도 갱신됨
- 맨 위에 가이드·메타가 각각 언제 기준인지 표시 (36시간 넘으면 붉게)

사전·트리 다시 만들기 (새 패치로 젬·노드가 바뀌었을 때): `tools/raw/ko.json`을 poe.ninja 한국어·영어 사전으로 바꾸고
`python3 tools/build_dict.py` → `dict.json`, `python3 tools/build_tree.py` → `tree.json`

## 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 앱 화면 전부 |
| `data.json` | 빌드·메타 원본 데이터(영어) + 아이콘(data URI). 폰 앱이 갱신해서 올림 |
| `tr.js` / `dict.json` | 원본 → 한글판 명칭 변환과 그 사전 |
| `tree.json` | 패시브 트리 지도 (노드 위치·연결·한글 이름·효과) |
| `char.json` | 내 캐릭터 원본(영어, poe.ninja). 폰 앱이 갱신해서 올림 |
| `collect/` | 폰 앱이 각 사이트 안에서 실행하는 수집·거래소 검색 스크립트 |
| `sw.js` / `manifest.webmanifest` | 오프라인 껍데기, 홈 화면 설치 |
| `android/` | 안드로이드 앱 (WebView + 새 버전 설치) |
| `tools/` | dict.json·tree.json 만드는 스크립트와 poe.ninja 사전 원본 |
