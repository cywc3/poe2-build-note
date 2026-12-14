# 작업 규칙

- 답변·커밋 메시지·화면 문구는 전부 한글로.
- 젬·아이템·패시브 노드·전직·장비 옵션 등 게임 명칭은 무조건 **한글판(한국어 클라이언트) 이름**.
  출처는 poe.ninja 한국어판이 불러오는 `assets.poe.ninja/d/*.json` 사전 (`tools/raw/ko.json`에 저장).
  변환은 웹의 `tr.js`가 `dict.json`(tools/build_dict.py 로 생성)으로 함. 사전에 없는 장비 옵션은 `tools/build_dict.py`의 `MANUAL` 표에 poe.ninja 한국어 툴팁 표기에 맞춰 추가.
- 저장소에는 **앱만** 둠. 빌드 데이터·내 빌드(★)·장착 체크·내 캐릭터·거래소 설정은 각 기기(localStorage)에 저장하고, 토큰을 넣으면 사용자 본인의 **비공개 Gist**('POE2 빌드 노트 · 개인 데이터 (앱이 자동 관리)')로 폰↔PC 동기화. 개인 데이터를 저장소에 올리지 않음.
- `data.json`은 예시 빌드(인필트레이터·파편 덫) 원본(영어). 그래도 작업 전에는 `git pull`.
- 빌드 목록은 mobalytics 직업별 페이지(`/poe-2/<직업>-builds`)의 소개 빌드 전부(전문가 검증·크리에이터·미검증 소개, 약 150개)를 '전직 + 주 스킬'로 묶음 (`collect/catalog.js`, 직업 태그만 바꿔 같은 목록 위젯 호출). `/poe-2/builds`는 전문가 검증만이라 인기 빌드가 빠짐. 주 스킬 = 제목 일치 > 구간마다 보조 젬 가장 많은 스킬(뒤 구간 가중) → 웹이 poe.ninja 시즌 주 스킬 목록으로 거름. 제목에 leveling/campaign 이 있는 스타터 전용 가이드는 같은 작성자·전직의 엔드게임 가이드 주 스킬로 묶음. 빌드 선택 창은 직업 버튼 → 그 직업 묶음을 좋아요 순 10위까지. 스타터 = 'starter' 태그 중 좋아요 1위, 엔드게임 = 'end-game' 태그 중 좋아요 1위. 묶음 이름이 바뀌어도 이미 쓰던 빌드는 가이드 주소로 찾아 원래 id 유지. 메타는 poe.ninja 시즌 전체(`ninja.js {season}`) + 빌드별(`{cls, skill}`).
- 데이터 수집은 폰 앱의 숨은 브라우저 + `collect/*.js` (GitHub 서버는 두 사이트가 403으로 막음. 우회하지 않음).
- 거래소(카카오 poe.kakaogames.com/trade2)는 카카오 로그인 + Cloudflare 사람 확인이 필요 → 사용자가 앱의 로그인 창에서 직접 함. 자동으로 풀거나 우회하지 않음. 검색은 버튼·탭 열 때만(요청 한도 준수, `collect/trade.js`가 X-Rate-Limit 헤더 보고 대기).
- 웹을 고치면 Pages로 바로 반영되고 앱도 따라 바뀜. `android/` 를 고칠 때만 새 APK가 나옴(Actions → Releases).
- 서명 키는 저장소에 넣지 않음 (Secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`).
- 앱 업데이트는 앱을 열 때만 확인 (주기적 확인 없음).
- 스킬 사용법(`PLAY`)·젬 레벨 순서(`UPG`)는 Fubgun 쉐도우 가이드를 직접 한글로 정리한 표. 원문 메모(`variant.notes.gems`)의 지문을 `PLAY_FP`에 적어 두고, 원문이 바뀌면 앱이 '바뀜' 알림을 띄움 → 다시 정리할 땐 표를 고친 뒤 `PLAY_FP`도 새 지문으로 바꿀 것. 다른 빌드는 원문 메모(영어, 게임 이름만 한글판)를 그대로 보여줌.
- 젬 설명창: `gem_desc.json` = poe2db 한국어판 `/kr/Skill_Gems`(스킬젬Summary 탭)·`/kr/Support_Gems`(보조젬List 탭) 목록에서 뽑은 한글 이름·태그·등급·설명 (키는 영어 이름, 약 1,170개). 새 젬이 생기면 같은 목록에서 다시 뽑아 갱신. 빌드 가이드는 젬을 길게 눌러(짧게는 장착 표시), 내 캐릭터는 그냥 눌러 띄움. 수치·레벨별 표는 poe2db 링크로.
