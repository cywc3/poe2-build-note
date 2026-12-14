# POE2 빌드 노트

Path of Exile 2 개인용 빌드 도우미 웹앱. GitHub Pages + 안드로이드 앱(사이트를 띄우는 껍데기).

- **빌드 가이드**: 고른 빌드의 가장 인기 있는(mobalytics 즐겨찾기 기준) 스타터·엔드게임 가이드를
  레벨 구간별로 — 장비(옵션 ★필수 표시), 스킬 젬·보조 젬, 패시브 우선순위, 전직 노드 순서.
  젬을 누르면 장착/미장착 토글, 구간마다 장착 현황 %. 이전 구간에 없던 젬은 `신규`.
- **시즌 메타**: poe.ninja 기준 전체 전직 분포, 같은 전직의 무기 구성, 같은 빌드 상위권의
  스킬·보조 젬·스피릿 스킬·고유 아이템·전직 노드 사용률, 가이드 vs 상위권 비교, 레벨 상위 100명.
- 명칭은 전부 **한글판 이름** (poe.ninja 한국어판 사전 기준).

지금 들어 있는 빌드: 쉐도우 인필트레이터 · 덫 (Fubgun 레벨링 + 엔드게임 가이드).

## 주소
- 웹: https://cywc3.github.io/poe2-build-note/
- 안드로이드 앱: [Releases](https://github.com/cywc3/poe2-build-note/releases/latest)의 `poe2note.apk`

## 앱 업데이트
- 웹(index.html·data.json)을 고치면 Pages에 바로 반영 → 앱도 그대로 바뀜(앱은 사이트를 띄우기만 함).
- `android/` 를 고치면 Actions가 APK를 만들어 Releases에 `app-v1.0.N`으로 올림.
  앱을 열면 최신 Release를 확인해 새 버전 알림 → `설치`를 누르면 앱 안에서 받아 바로 설치.

## 처음 설정 (한 번만)
1. **Settings → Secrets and variables → Actions → New repository secret** 두 개
   - `ANDROID_KEYSTORE_B64` : 서명 키 파일(base64)
   - `ANDROID_KEYSTORE_PASSWORD` : 서명 키 비밀번호
   (같은 키로 서명해야 다음 버전을 덮어 설치할 수 있어요. 키는 저장소에 넣지 않아요)
2. **Settings → Pages → Deploy from a branch → `main` / root** → Save
3. **Actions → 안드로이드 앱 빌드 → Run workflow** 로 첫 APK 만들기 → Releases에서 폰으로 받아 설치

## 데이터 갱신
데이터는 브라우저로 사이트를 열어 뽑아 옴 (mobalytics는 페이지에 박힌 데이터, poe.ninja는 protobuf API + 한국어 사전).
1. 원본: `tools/raw/bundle.json`(빌드·메타·아이콘), `tools/raw/ko.json`(poe.ninja 한국어·영어 사전)
2. `python3 tools/translate.py` → `data.json` (한글판 명칭으로 변환)
3. 커밋·푸시

## 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 앱 화면 전부 |
| `data.json` | 빌드·메타 데이터 + 아이콘(data URI) |
| `sw.js` / `manifest.webmanifest` | 오프라인 껍데기, 홈 화면 설치 |
| `android/` | 안드로이드 앱 (WebView + 새 버전 설치) |
| `tools/` | 데이터 변환 스크립트와 원본 |
