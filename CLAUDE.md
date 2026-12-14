# 작업 규칙

- 답변·커밋 메시지·화면 문구는 전부 한글로.
- 젬·아이템·패시브 노드·전직·장비 옵션 등 게임 명칭은 무조건 **한글판(한국어 클라이언트) 이름**.
  출처는 poe.ninja 한국어판이 불러오는 `assets.poe.ninja/d/*.json` 사전 (`tools/raw/ko.json`에 저장).
  변환은 웹의 `tr.js`가 `dict.json`(tools/build_dict.py 로 생성)으로 함. 사전에 없는 장비 옵션은 `tools/build_dict.py`의 `MANUAL` 표에 poe.ninja 한국어 툴팁 표기에 맞춰 추가.
- `data.json`은 원본(영어)이고 폰 앱이 수시로 저장소에 직접 커밋함 → 작업 전에 항상 `git pull`.
- 데이터 수집은 폰 앱의 숨은 브라우저 + `collect/*.js` (GitHub 서버는 두 사이트가 403으로 막음. 우회하지 않음).
- 거래소(카카오 poe.kakaogames.com/trade2)는 카카오 로그인 + Cloudflare 사람 확인이 필요 → 사용자가 앱의 로그인 창에서 직접 함. 자동으로 풀거나 우회하지 않음. 검색은 버튼·탭 열 때만(요청 한도 준수, `collect/trade.js`가 X-Rate-Limit 헤더 보고 대기).
- 웹을 고치면 Pages로 바로 반영되고 앱도 따라 바뀜. `android/` 를 고칠 때만 새 APK가 나옴(Actions → Releases).
- 서명 키는 저장소에 넣지 않음 (Secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`).
- 앱 업데이트는 앱을 열 때만 확인 (주기적 확인 없음).
