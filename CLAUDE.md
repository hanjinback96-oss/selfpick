# CLAUDE.md — 셀프픽 프로젝트 맥락

이 저장소는 **셀프픽** 시안입니다. Claude Code가 이어받아 작업할 때 이 문서를 먼저 읽으세요.

## 1. 프로젝트 목적

전국 단위 **인테리어 공정별 업체 배너 안내 + 애드센스 정보 포털**.

- 사용자는 "지역 + 공정"을 고르고, 해당 조건의 업체 목록을 본다.
- 업체는 **무수수료·사전 동의 기반**으로 게시된다. 사이트는 중개·시공의 당사자가 아니다.
- 수익은 **애드센스 광고**에서만 나온다. 업체에게 배너비·수수료를 받는 구조가 아니다.
  (수수료를 받는 구조로 바꾸면 사업자등록·세금계산서 의무가 생기므로, 그 변경은 사용자 결정 사항이다.)

## 2. 구조 (번들러 없음 · 정적 페이지 생성)

- 정적 HTML/CSS/JS. GitHub Pages(`main` 브랜치 루트)에 커밋된 파일 그대로 배포된다.
- **페이지마다 실제 주소가 있는 정적 HTML**이다 (검색엔진 색인용). `scripts/build.mjs`가 `data/*.js`와
  `views.js`로 본문을 미리 그려 아래 파일을 만든다. 생성물도 커밋한다.

  | 주소 | 생성 파일 |
  | --- | --- |
  | `/` | `index.html` — 손님용 첫 화면: 지역 17곳을 가장 먼저·크게, 이어서 신뢰 띠 → **추천 슬라이드**(`homeSlides()`: 일정표·욕실/주방 가이드·업체 찾기·입점, 6초 자동 넘김·스와이프·멈춤 버튼, 동작은 `app.js`의 `setupSlider`) → 가이드·일정표·입점 안내 (공정 대분류·세부 공정 고르기와 업체 목록은 두지 않음) |
  | `/vendors/` | `vendors/index.html` — 상단 메뉴 "업체 찾기": 공정 대분류 카드·세부 공정 묶음 + 지역·검색 필터 + 업체 목록 |
  | `/category/<id>/` | `category/<id>/index.html` (6개) |
  | `/process/<id>/` | `process/<id>/index.html` (25개) |
  | `/guides/` | `guides/index.html` |
  | `/guide/<slug>/` | `guide/<slug>/index.html` |
  | `/join/` | `join/index.html` |
  | `/vendor/<id>/` | `vendor/<id>/index.html` — 업체 상세 (카드의 업체명·사진·"자세히 보기"로 연결). 사진·배지·활동 지역·공정·연락처, **시공 사진 갤러리 6장**(`vendorGallery` — `gallery` 필드가 없으면 `SAMPLE_GALLERY` 그림 묶음 `images/samples/<공정>-<1~5>.svg`에서 자동, 누르면 크게 보기 `setupGallery`), 문의 전 확인할 것(대표 공정 가이드 체크리스트), 관련 가이드, 같은 공정 다른 업체. **샘플 업체 단계라 `noindex` + sitemap 제외** (`pageMeta`의 `robots`) — 실제 업체를 동의 받아 게시하면 해제 |
  | `/regions/` · `/region/<code>/` | 지역 목록 · 17개 시·도별 페이지 (공정별 업체 수, 업체 목록, 공사 전 확인할 점) |
  | `/schedule/` | 셀프 인테리어 공정 일정표 (시작일 → 25개 공정 날짜 자동 계산, 브라우저 자동 저장, CSV·A4 인쇄). 공정 칸마다 **담은 업체**(이름·연락처·빼기, 없으면 "업체 찾아 담기") — 업체 상세의 "일정에 담기"(`vendorPickHTML`, `app.js` `setupPick`)가 같은 저장소 `items[<공정>].vendor`만 바꾸고 날짜·메모는 건드리지 않음. 담은 업체 카드는 목록에서 "✓ 내 일정표에 담음" 표시(`markPickedCards`) |
  | `/about/` · `/contact/` | 사이트 소개 · 문의 안내 |
  | `/privacy/` · `/terms/` | 개인정보처리방침 · 이용약관 전문 (푸터 링크는 클릭 시 모달, 크롤러는 페이지로) |
  | (없는 주소) | `404.html` |
  | — | `sitemap.xml` |

- 예전 해시 주소(`#/guide/<slug>` 등)로 들어오면 `app.js`가 새 주소로 `location.replace` 한다.
- 데이터는 전부 `data/*.js`의 전역 변수. 새 의존성·번들러를 추가하지 말 것 (빌드 스크립트도 Node 기본 모듈만 사용).

| 파일 | 역할 |
| --- | --- |
| `scripts/page-template.html` | 모든 페이지의 셸(헤더·필터바·푸터·면책 문구·모달), SEO 메타 자리, AdSense 스크립트 자리 |
| `scripts/build.mjs` | 정적 페이지·404·sitemap 생성 + 데이터 점검. `--check`는 생성물이 최신인지 확인만 |
| `views.js` | 화면 렌더러(순수 함수, `window.SP`). 페이지 제목·설명·구조화 데이터(`pageMeta`, `structuredData`), 약관 원문 `POLICY`와 보강 항목 `POLICY_ADDENDUM`도 여기 |
| `app.js` | 브라우저 동작만: 지역·검색 필터(`?region=&q=`), 광고 토글, 약관 모달, 실제 광고 칸 채우기, 문구 복사, 예전 주소 이동, 입점 신청 폼(`setupJoinForm`), 공정 일정표(`setupSchedule` — localStorage `selfpick.schedule.v1`, CSV, 인쇄) |
| `styles.css` | 전체 스타일. 색·간격은 `:root` 변수 |
| `data/site.js` | `SITE` — 브랜드명, **배포 주소 `siteUrl`**, 문의처, 애드센스(`adsense.enabled`·`client`·`slots`), 광고 자리 시안 표시 여부 |
| `data/categories.js` | `REGIONS`(17개 시·도 + 정식 명칭 `full`·지역 안내 `tips`), `CATEGORIES`(6대 분류·25개 세부 공정, 공정별 일정표 기본 작업일 `days`), `PROCESS_INDEX`, `SCHEDULE_ORDER`(일정표의 실제 시공 순서·단계·안내 — 25개 공정이 정확히 한 번씩, 빌드에서 점검) |
| `data/banners.js` | `VENDORS`(샘플 업체), `JOIN_FIELDS`, `JOIN_PROPOSAL`, `BANNER_SPECS`, `SAMPLE_PHONE` |
| `data/guides.js` | `GUIDES`(공정 가이드 25편, 공정당 1편), `COST_NOTE`, `COST_FACTOR_NOTE` |

> ⚠️ `index.html`, `404.html`, `sitemap.xml`, `vendors/ category/ process/ guides/ guide/ join/` 폴더는 **자동 생성물**이다.
> 직접 고치지 말고 템플릿·데이터·`views.js`를 고친 뒤 `node scripts/build.mjs`를 실행해 함께 커밋한다.
> 링크는 항상 `views.js`의 `link("guide/x/")`로 만든다 (페이지 깊이에 맞는 상대 경로가 붙는다).

## 3. 데이터 규칙 (깨면 안 됨)

1. **업체 정보는 전부 샘플**: 이름에 `샘플`, 상태 태그 `[샘플]`/`입점 대기`, 전화번호는 `010-0000-0000`.
   실제 업체 상호·개인 전화번호·주소를 **동의 없이** 넣지 않는다 (개인정보보호법).
2. 실제 업체 데이터를 넣을 때도 **사전 동의 확인 절차**를 거친 뒤에만 넣는다.
3. 세부 공정 `id`는 영문 소문자·하이픈. URL과 `VENDORS[].processes`, `GUIDES[].processId`가 이 id로 연결된다.
4. 가이드 `slug`는 URL(`/guide/<slug>/`)이 되므로 한 번 정하면 바꾸지 않는다. 바꾸면 빌드가 옛 폴더를 지우므로 검색 유입이 끊긴다.
5. **면책 문구**(`scripts/page-template.html` 푸터 + `/join/` 운영 원칙)와 **이용약관·개인정보처리방침 모달**(`app.js`의 `POLICY`)을
   삭제하거나 약화하지 않는다. 약관 원문은 `views.js`의 `POLICY`에 있고, 덧붙일 내용은 `POLICY_ADDENDUM`에 추가한다.
6. 비용 수치는 예시값이다. 근거 없이 숫자를 새로 만들지 말고, 바꿀 때는 출처·기준 시점을 함께 남긴다.
   근거 있는 금액이 없는 가이드는 `costs` 대신 `costFactors`(견적 항목·단위·변동 요인)만 쓴다.
   일정표 기본 기간(`days`)도 예시값이다. 가이드 본문의 기간과 어긋나지 않게 맞추고, 화면의 "예시 기본값" 안내를 지우지 않는다.
7. 광고 영역은 반드시 `광고` 표시가 있는 `adSlot()`을 통해 넣는다(광고와 콘텐츠 구분).
   실제 광고는 `SITE.adsense.enabled`·`client`·`slots`로만 켠다. 켜면 빌드가 `<head>` 스크립트와 `ads.txt`를 만든다.

## 4. 디자인 톤

- 한국어 UI 100%. 딱딱한 관공서 톤도, 과한 마케팅 톤도 아닌 **실용 정보 사이트** 톤.
- 색은 **아이보리 바탕 · 딥 포레스트 그린 · 테라코타 포인트** 체계(`styles.css` `:root`). 홈스타일링 매거진처럼 포근하되 핵심 버튼은 한눈에 보이게.
  - 바탕 `--bg`(아이보리)·카드 `--card`(웜 화이트), 글자 `--ink` 웜 차콜.
  - 히어로·프리미엄 배너·푸터·선택된 메뉴 등 진한 띠는 `--deep`(딥 포레스트 그린), 링크·선택 칩은 `--green`, 연한 바탕은 `--green-soft`.
  - **핵심 행동 버튼·배지만** `--accent`(테라코타): 검색 버튼, 신청·제출, CTA, 프리미엄·단계 배지, 복사 버튼. 남발하면 눈에 띄지 않으므로 늘리지 않는다.
  - 새 색을 추가하지 말고 웜 그레이 단계(`--ink-2`, `--ink-3`, `--line`)로 위계를 만든다. 차가운 회청색(#eef2f7 등)을 하드코딩하지 않는다.
- 모바일 우선. 720px 이하에서 1열, 900px 이하에서 2열.
- 새 컴포넌트는 `styles.css`의 기존 클래스(`.vendor-card`, `.ad-slot`, `.notice-box` 등)를 재사용한다.

## 5. 앞으로 할 일 (우선순위 제안)

1. 애드센스 승인용 콘텐츠 보강 — ~~공정 25개 전부 가이드 작성~~, ~~초기 8편 보강(섹션 4·체크리스트 8·FAQ 4)~~ 완료. 남은 일:
   새 17편의 `costFactors`(금액 없는 견적 구성표)를 출처·기준 시점이 있는 `costs`로 바꿀지 결정
2. ~~가이드 목차·관련 가이드, 지역별 페이지(`/region/<code>/`)~~ 완료 — 새 라우트를 더할 때는 `views.js`의 `pathOf`·`allRoutes`·`renderRoute`·`pageMeta`에 함께 추가.
   지역 `tips`에는 통계·숫자를 넣지 않는다(규칙 6과 같은 이유).
3. ~~sitemap 자동 생성~~ → `scripts/build.mjs`로 완료
4. ~~애드센스 코드 자리 준비~~ 완료 — 남은 일: 실제 게시자 ID·문의 이메일 입력, 자체 도메인 연결(아래 메모), 승인 후 광고 단위 ID 입력
   - 메모: 애드센스 사이트 등록과 `ads.txt`는 직접 소유한 도메인 루트 기준이라 `github.io/selfpick/` 하위 경로로는 어렵다.
     도메인을 연결하면 `SITE.siteUrl`을 바꾸고, GitHub Pages 설정에 도메인을 넣은 뒤 빌드한다.
5. ~~업체 입점 신청 폼~~ 완료 (`/join/#apply`, `views.js`의 `joinFormHTML`, 제출 처리는 `app.js`의 `setupJoinForm`).
   - `SITE.joinForm.endpoint`가 비어 있으면 메일 앱으로 신청서를 보낸다(`mailto:` + 복사용 내용). 폼 수신 서비스(예: Formspree) 주소를 넣으면 그곳으로 POST한다.
     서비스를 쓰면 `SITE.joinForm.provider`에 이름을 넣는다 — 개인정보처리방침 "10. 입점 신청서 처리"에 위탁 문구가 표시된다.
   - 개인정보 수집·이용 동의는 필수다. 신청서는 **게시 동의가 아니다** — 게시 전 별도 동의서를 받는 원칙을 유지한다.
6. 브랜드명을 다시 바꿀 때는 `data/site.js`의 `SITE.brand`·`brandEn`을 먼저 교체하고, 하드코딩된 "셀프픽" 문자열(`app.js` 약관, `data/banners.js` 제안 문구)을 함께 검색해 교체한 뒤 빌드한다. 템플릿·메타는 `SITE.brand`를 따른다.

## 6. 검증 방법

```bash
node scripts/build.mjs            # 데이터·템플릿 수정 후 항상 실행 (데이터 규칙 위반 시 빌드 실패)
node scripts/build.mjs --check    # 커밋 전: 생성물이 최신인지 확인
python3 -m http.server 8000       # 로컬 확인 (file:// 로 열면 폴더 링크가 동작하지 않음)
```
브라우저에서 `http://localhost:8000` → 홈, `/process/bathroom/`, `/guide/bathroom-tile/`, `/join/` 순으로 확인.
예전 주소 `/#/guide/bathroom-tile`이 `/guide/bathroom-tile/`로 이동하는지도 본다.
콘솔 에러가 없어야 하고, 모바일 폭(390px)에서 필터·카드가 1열로 정상 표시되어야 한다.
