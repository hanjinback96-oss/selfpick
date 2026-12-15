# 셀프픽 (SELFPICK)

전국 인테리어 **공정별 업체 배너 안내 + 애드센스 정보 포털** 시안입니다.
철거부터 입주청소까지 6대 분류·25개 세부 공정으로 업체를 찾고, 공정 가이드로 견적 기준을 확인하는 구조입니다.

- 순수 정적 사이트 — 페이지마다 실제 주소(`/guide/bathroom-tile/` 등)를 가진 HTML을 미리 생성해 검색엔진이 바로 읽을 수 있음
- 생성은 `node scripts/build.mjs` (의존성 없음, Node 18+). 생성된 파일까지 커밋하면 GitHub Pages가 그대로 배포
- 모든 화면 한국어, 모바일 우선 반응형

---

## 1. 폴더 구조

```
scripts/page-template.html  모든 페이지의 셸 (헤더·필터바·푸터·면책 문구·모달·SEO 메타 자리)
scripts/build.mjs           정적 페이지·404·sitemap 생성 + 데이터 점검
views.js                    화면 렌더러 (브라우저·빌드 공용) + 페이지 제목·설명·구조화 데이터
app.js                      브라우저 동작 (필터·광고 토글·약관 모달·문구 복사·예전 주소 이동)
styles.css                  전체 스타일 (:root 변수로 색·간격 조정)
data/site.js                브랜드명·배포 주소(siteUrl)·연락처·애드센스 설정
data/categories.js          지역 17개 + 6대 분류 25개 세부 공정
data/banners.js             업체 배너(샘플) · 입점 신청 항목 · 제안 문구 · 배너 규격
data/guides.js              공정 가이드 25편 (본문·목차·체크리스트·비용표 또는 견적 구성표·FAQ)
robots.txt, .nojekyll

── 아래는 자동 생성물 (직접 고치지 말 것) ──
index.html, 404.html, sitemap.xml
vendors/  category/<id>/  process/<id>/  guides/  guide/<slug>/  join/
```

## 2. 화면(주소)

| 주소 | 화면 |
| --- | --- |
| `/` | 홈 — 히어로, 대분류 6개, 세부 공정 태그, 업체 목록, 가이드 |
| `/vendors/` | 업체 전체 목록 (지역·검색 필터, `?region=busan&q=욕실` 형태로 공유 가능) |
| `/category/<id>/` | 대분류별 목록 + 세부 공정 칩 |
| `/process/<id>/` | 세부 공정별 목록 + 관련 가이드 |
| `/guides/` | 공정 가이드 목록 |
| `/guide/<slug>/` | 가이드 본문 (비용표·체크리스트·FAQ + 하단 업체 배너) |
| `/join/` | 입점 안내 (제안 문구 복사·배너 규격·신청 항목·절차) |

예전 주소(`#/guide/<slug>` 등)로 들어오면 새 주소로 자동 이동합니다.

각 페이지에는 고유한 `<title>`·`meta description`·`canonical`·Open Graph 태그와
구조화 데이터(JSON-LD: 사이트, 이동 경로, 가이드는 Article·FAQPage)가 들어갑니다.

## 3. 자주 고치는 곳 — 고친 뒤에는 꼭 빌드

```bash
node scripts/build.mjs
```

- **브랜드명·연락처·배포 주소**: `data/site.js`의 `SITE.brand`, `SITE.contactEmail`, `SITE.siteUrl`
- **지역 추가/변경**: `data/categories.js`의 `REGIONS`
- **공정 추가**: `CATEGORIES[].processes`에 객체 추가 (`id`는 영문 소문자·하이픈) → 빌드하면 `/process/<id>/` 생성
- **업체 추가**: `data/banners.js`의 `VENDORS` (`processes`에 공정 id 연결)
- **가이드 추가**: `data/guides.js`의 `GUIDES` (`slug`만 정하면 `/guide/<slug>/` 생성, sitemap 자동 반영)
- **헤더·푸터·메타 공통 부분**: `scripts/page-template.html`
- **페이지 제목·설명 문구 규칙**: `views.js`의 `pageMeta()`
- **색상**: `styles.css`의 `:root` 변수 (CSS만 고친 경우는 빌드 불필요)

빌드는 데이터 규칙도 점검합니다. 업체 이름에 `샘플`이 없거나, 전화번호가 `010-0000-0000`이 아니거나,
없는 공정·지역 id를 쓰면 빌드가 멈춥니다. 커밋 전에는 `node scripts/build.mjs --check`로 생성물이 최신인지 확인하세요.
로컬 확인은 `python3 -m http.server 8000` 후 `http://localhost:8000` (파일을 직접 열면 폴더 링크가 동작하지 않습니다).

## 4. 애드센스

1. `scripts/page-template.html` 상단의 AdSense 스크립트 주석을 해제하고 `ca-pub-…` 값을 실제 값으로 교체한 뒤 빌드
2. `data/site.js`의 `SITE.adsense.slots`에 광고 단위 ID 입력
3. 광고 자리 시안은 `views.js`의 `adSlot()`이 그립니다. 실제 광고를 넣을 때는 이 함수가 반환하는
   `<div class="ad-slot">` 안에 `<ins class="adsbygoogle">` 코드를 넣으면 됩니다.
4. 헤더의 `광고 자리 숨기기` 버튼은 확인용 토글입니다 (기본 켜짐).

## 5. ⚠️ 운영 전 반드시 지켜야 할 규칙

이 사이트의 핵심 원칙은 **"동의 없는 업체 정보 게시 금지"** 입니다.

- 실제 업체의 상호·개인 전화번호·주소를 **동의 없이** 게시하지 않습니다.
  개인정보보호법상 사업자 연락처라도 개인 번호는 개인정보에 해당할 수 있습니다.
- 게시 전 업체의 **서면 또는 전자 동의**를 받고, 동의 철회 요청 시 즉시 게시를 중단합니다.
- 현재 저장소의 업체 데이터는 **전부 샘플**(`[샘플]`, `010-0000-0000`)입니다.
  실제 데이터로 바꿀 때는 이 규칙을 지켜 주세요.
- 사이트는 **중개·시공의 당사자가 아닙니다.** 하단 면책 문구(`scripts/page-template.html` 푸터)를 삭제하지 마세요.
- 비용 수치는 시안용 개략값입니다(`data/guides.js`의 `COST_NOTE`). 실제 운영 전 지역·시점 기준으로 갱신하세요.

## 6. 배포 (GitHub Pages)

```bash
git add .
git commit -m "셀프픽 초기 시안"
git remote add origin https://github.com/hanjinback96-oss/selfpick.git
git push -u origin main
```

저장소 **Settings → Pages → Source: Deploy from a branch → Branch: `main` / (root)** 로 설정하면
`https://hanjinback96-oss.github.io/selfpick/` 에서 열립니다. 자체 도메인으로 옮기면 `SITE.siteUrl`을 바꾸고 다시 빌드하세요
(canonical·sitemap·404 페이지 경로가 이 값을 따릅니다).

## 7. 시안 데이터에 대한 메모

요청서에는 "6대 분류 · 25개 세부 공정"이라고 적혀 있었지만, 전달받은 세부 공정 이름은 **23개**였습니다.
개수를 맞추기 위해 아래 **2개를 추가**해 25개로 맞췄습니다. 원치 않으시면 `data/categories.js`에서
해당 객체를 지우면 목록·배너·가이드가 자동으로 따라갑니다.

| 구분 | 요청 목록 | 현재 데이터 | 추가된 항목 |
| --- | --- | --- | --- |
| 철거·기초 | 4개 | 4개 | — |
| 목공·금속·창호 | 4개 | 5개 | `문·문틀 교체` |
| 바닥·벽면·도장 | 5개 | 5개 | — |
| 설비·전기·조명 | 4개 | 4개 | — |
| 주방·욕실·가구 | 3개 | 4개 | `수전·위생기구 교체` |
| 마감·클리닝·종합 | 3개 | 3개 | — |
| **합계** | **23개** | **25개** | |

추가한 2개는 요청 목록과 겹치지 않으면서 실제 공정 분류에서 자주 쓰이는 항목입니다.
(`data/categories.js`에서 `door-frame`, `fixture`)
