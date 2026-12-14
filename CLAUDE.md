# 작업 규칙

- 답변·커밋 메시지·화면 문구는 전부 한글로.
- 젬·아이템·패시브 노드·전직·장비 옵션 등 게임 명칭은 무조건 **한글판(한국어 클라이언트) 이름**.
  출처는 poe.ninja 한국어판이 불러오는 `assets.poe.ninja/d/*.json` 사전 (`tools/raw/ko.json`에 저장).
  사전에 없는 장비 옵션은 `tools/translate.py`의 `MANUAL` 표에 poe.ninja 한국어 툴팁 표기에 맞춰 추가.
- 웹을 고치면 Pages로 바로 반영되고 앱도 따라 바뀜. `android/` 를 고칠 때만 새 APK가 나옴(Actions → Releases).
- 서명 키는 저장소에 넣지 않음 (Secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`).
- 앱 업데이트는 앱을 열 때만 확인 (주기적 확인 없음).
