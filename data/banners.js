/* =========================================================
   셀프픽 — 업체 배너 데이터 (전부 샘플)
   ---------------------------------------------------------
   ⚠️ 중요: 이 파일에는 실제 업체의 상호·전화번호·주소를 절대 넣지 않습니다.
      모든 항목은 [샘플] 표시와 010-0000-0000 으로만 구성된 시안용 데이터입니다.

   필드 설명
   - id        : 고유 값 (영문 소문자·하이픈)
   - name      : 카드에 보이는 이름 (샘플임이 드러나게 작성)
   - region    : data/categories.js 의 REGIONS code (17개 시·도)
   - area      : 지역 표시 문구 (예: "서울 강서")
   - processes : 해당 업체가 하는 세부 공정 id 배열 (PROCESS_INDEX 참고)
   - tagline   : 한 줄 소개 (30자 안팎)
   - status    : "sample" | "pending"  → 카드에 [샘플] / [입점 대기] 로 표시
   - premium   : true 이면 목록 상단 프리미엄 배너로 노출
   - image     : (선택) 대표 사진 경로, 사이트 루트 기준 (예: "images/samples/x.svg")
                 실제 업체 사진은 게시 동의를 받은 뒤에만 넣습니다
   - imageAlt  : (선택) 사진 설명 문구
   - gallery   : (선택) 상세 페이지 시공 사진 [{ src: "images/...", alt: "설명" }, ...]
                 없으면 샘플 업체는 SAMPLE_GALLERY 그림 묶음에서 공정에 맞춰 자동으로 채웁니다
   상세페이지는 사이트 안의 /vendor/<id>/ 로만 만듭니다 (업체 외부 사이트 링크 없음).
   id 는 상세 주소가 되므로 영문 소문자·숫자·하이픈으로 쓰고, 한 번 정하면 바꾸지 않습니다.
   ========================================================= */

window.SAMPLE_PHONE = "010-0000-0000";

/* 샘플 업체 상세 갤러리용 그림 묶음: images/samples/<공정 id>-<1~shots>.svg
   (직접 그린 시안용 그림 — 실제 업체·현장 사진이 아닙니다. 빌드가 파일이 다 있는지 점검합니다) */
window.SAMPLE_GALLERY = { dir: "images/samples/", shots: 5, perVendor: 6 };

window.VENDORS = [
  /* ---------- 프리미엄 배너 (공정 대분류별 1개씩) ---------- */
  {
    id: "premium-demolition-a",
    name: "샘플 철거 A",
    region: "seoul",
    area: "서울 전지역",
    processes: ["general-demolition", "partial-demolition"],
    tagline: "철거·폐기물 반출까지 하루 안에 정리하는 팀 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "demolition"
  },
  {
    id: "premium-wood-a",
    name: "샘플 목공창호 A",
    region: "gyeonggi",
    area: "경기 남부",
    processes: ["carpentry", "window-frame"],
    tagline: "가벽·몰딩과 창호 교체를 함께 진행 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "wood-metal"
  },
  {
    id: "premium-surface-a",
    name: "샘플 도배마루 A",
    region: "busan",
    area: "부산 전지역",
    processes: ["wallpaper", "flooring"],
    tagline: "도배·마루 25평 기준 2일 공정 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "surface"
  },
  {
    id: "premium-facility-a",
    name: "샘플 전기설비 A",
    region: "incheon",
    area: "인천·부천",
    processes: ["electric-light", "plumbing"],
    tagline: "배선 정리와 누수 탐지를 함께 보는 설비팀 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "facility"
  },
  {
    id: "premium-kb-a",
    name: "샘플 욕실주방 A",
    region: "daegu",
    area: "대구 전지역",
    processes: ["bathroom", "kitchen"],
    tagline: "욕실·싱크대 철거부터 마감까지 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "kitchen-bath"
  },
  {
    id: "premium-finish-a",
    name: "샘플 준공청소 A",
    region: "daejeon",
    area: "대전·세종",
    processes: ["cleaning", "grout-coating"],
    tagline: "공사 분진 청소와 줄눈 마감을 한 번에 (샘플)",
    status: "sample",
    premium: true,
    premiumCategory: "finish"
  },

  /* ---------- 철거·기초 ---------- */
  {
    id: "v-dem-01", name: "샘플철거 1호", region: "seoul", area: "서울 강서",
    processes: ["general-demolition"], tagline: "아파트 전체 철거, 폐기물 반출 포함", status: "sample",
    image: "images/samples/general-demolition-1.svg", imageAlt: "일반철거 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-02", name: "샘플철거 2호", region: "gyeonggi", area: "경기 수원",
    processes: ["general-demolition", "floor-demolition"], tagline: "마루·장판 철거 후 바탕 정리", status: "sample",
    image: "images/samples/general-demolition-2.svg", imageAlt: "일반철거 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-03", name: "샘플철거 3호", region: "busan", area: "부산 사상",
    processes: ["partial-demolition"], tagline: "욕실·주방 부분철거 전문", status: "sample",
    image: "images/samples/partial-demolition-1.svg", imageAlt: "부분철거·폐기물 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-04", name: "샘플철거 4호", region: "incheon", area: "인천 남동",
    processes: ["partial-demolition", "general-demolition"], tagline: "소형 폐기물 반출·처리 대행", status: "sample",
    image: "images/samples/partial-demolition-2.svg", imageAlt: "부분철거·폐기물 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-05", name: "샘플방수 1호", region: "gyeonggi", area: "경기 고양",
    processes: ["waterproofing"], tagline: "욕실·베란다 방수와 미장", status: "sample",
    image: "images/samples/waterproofing-1.svg", imageAlt: "방수·미장 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-06", name: "샘플방수 2호", region: "daegu", area: "대구 수성",
    processes: ["waterproofing"], tagline: "누수 흔적 보수 후 재방수", status: "pending",
    image: "images/samples/waterproofing-2.svg", imageAlt: "방수·미장 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-dem-07", name: "샘플철거 5호", region: "sejong", area: "세종 전지역",
    processes: ["general-demolition", "floor-demolition"], tagline: "세종 아파트 철거·폐기물 반출", status: "sample",
    image: "images/samples/general-demolition-3.svg", imageAlt: "일반철거 현장 샘플 그림 (실제 사진 아님)"
  },

  /* ---------- 목공·금속·창호 ---------- */
  {
    id: "v-wood-01", name: "샘플목공 1호", region: "seoul", area: "서울 마포",
    processes: ["carpentry"], tagline: "가벽·아트월·천장 간접조명 목공", status: "sample",
    image: "images/samples/carpentry-1.svg", imageAlt: "목공(몰딩·가벽·아트월) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-02", name: "샘플목공 2호", region: "gyeonggi", area: "경기 성남",
    processes: ["carpentry", "builtin"], tagline: "몰딩·걸레받이 마감 위주 소규모 목공", status: "sample",
    image: "images/samples/carpentry-2.svg", imageAlt: "목공(몰딩·가벽·아트월) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-03", name: "샘플창호 1호", region: "seoul", area: "서울 노원",
    processes: ["window-frame"], tagline: "이중창·로이유리 창호 교체", status: "sample",
    image: "images/samples/window-frame-1.svg", imageAlt: "샷시·창호 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-04", name: "샘플창호 2호", region: "chungbuk", area: "충북 청주",
    processes: ["window-frame", "partition-door"], tagline: "샷시 교체와 발코니 중문", status: "sample",
    image: "images/samples/window-frame-2.svg", imageAlt: "샷시·창호 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-05", name: "샘플중문 1호", region: "busan", area: "부산 해운대",
    processes: ["partition-door"], tagline: "현관 중문·폴딩도어 시공", status: "sample",
    image: "images/samples/partition-door-1.svg", imageAlt: "중문·폴딩도어 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-06", name: "샘플문틀 1호", region: "gyeonggi", area: "경기 용인",
    processes: ["door-frame"], tagline: "방문·욕실문 교체와 문틀 보수", status: "pending",
    image: "images/samples/door-frame-1.svg", imageAlt: "문·문틀 교체 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-wood-07", name: "샘플금속 1호", region: "seoul", area: "서울 송파",
    processes: ["metal-glass"], tagline: "난간·핸드레일·유리 파티션", status: "sample",
    image: "images/samples/metal-glass-1.svg", imageAlt: "금속·유리 현장 샘플 그림 (실제 사진 아님)"
  },

  /* ---------- 바닥·벽면·도장 ---------- */
  {
    id: "v-surf-01", name: "샘플도배 1호", region: "seoul", area: "서울 강남",
    processes: ["wallpaper"], tagline: "실크·합지 도배, 25평 1일 마감", status: "sample",
    image: "images/samples/wallpaper-1.svg", imageAlt: "도배(실크·합지) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-02", name: "샘플도배 2호", region: "busan", area: "부산 북구",
    processes: ["wallpaper"], tagline: "도배·장판 함께 진행하는 팀", status: "sample",
    image: "images/samples/wallpaper-2.svg", imageAlt: "도배(실크·합지) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-03", name: "샘플마루 1호", region: "gyeonggi", area: "경기 안양",
    processes: ["flooring"], tagline: "강마루·원목마루 시공", status: "sample",
    image: "images/samples/flooring-1.svg", imageAlt: "마루(강마루·원목·장판) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-04", name: "샘플타일 1호", region: "seoul", area: "서울 영등포",
    processes: ["tile"], tagline: "욕실·주방 타일과 줄눈 마감", status: "sample",
    image: "images/samples/tile-1.svg", imageAlt: "타일(욕실·현관·주방) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-05", name: "샘플타일 2호", region: "gwangju", area: "광주 광산",
    processes: ["tile", "grout-coating"], tagline: "현관·베란다 타일 보수", status: "sample",
    image: "images/samples/tile-2.svg", imageAlt: "타일(욕실·현관·주방) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-06", name: "샘플필름 1호", region: "seoul", area: "서울 관악",
    processes: ["interior-film"], tagline: "문·몰딩·상판 인테리어 필름", status: "pending",
    image: "images/samples/interior-film-1.svg", imageAlt: "인테리어 필름 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-07", name: "샘플도장 1호", region: "gangwon", area: "강원 원주",
    processes: ["paint"], tagline: "벽체 페인트·외벽 탄성코트", status: "sample",
    image: "images/samples/paint-1.svg", imageAlt: "페인트·탄성코트 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-surf-08", name: "샘플도배 3호", region: "chungnam", area: "충남 천안",
    processes: ["wallpaper", "flooring"], tagline: "도배·장판 동시 시공, 천안 인근", status: "sample",
    image: "images/samples/wallpaper-3.svg", imageAlt: "도배(실크·합지) 현장 샘플 그림 (실제 사진 아님)"
  },

  /* ---------- 설비·전기·조명 ---------- */
  {
    id: "v-fac-01", name: "샘플전기 1호", region: "seoul", area: "서울 동작",
    processes: ["electric-light"], tagline: "매입등·간접조명 배선 정리", status: "sample",
    image: "images/samples/electric-light-1.svg", imageAlt: "전기·조명(배선·매입등) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fac-02", name: "샘플전기 2호", region: "incheon", area: "인천 부평",
    processes: ["electric-light"], tagline: "콘센트·스위치 증설, 분전반 점검", status: "sample",
    image: "images/samples/electric-light-2.svg", imageAlt: "전기·조명(배선·매입등) 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fac-03", name: "샘플설비 1호", region: "busan", area: "부산 동래",
    processes: ["plumbing"], tagline: "급수·배수관 교체와 누수 탐지", status: "sample",
    image: "images/samples/plumbing-1.svg", imageAlt: "설비·배관·누수 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fac-04", name: "샘플설비 2호", region: "gyeonggi", area: "경기 부천",
    processes: ["plumbing", "fixture"], tagline: "욕실 배관·수전 교체", status: "sample",
    image: "images/samples/plumbing-2.svg", imageAlt: "설비·배관·누수 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fac-05", name: "샘플에어컨 1호", region: "seoul", area: "서울 서초",
    processes: ["hvac"], tagline: "시스템에어컨 배관 매립·실내기 설치", status: "sample",
    image: "images/samples/hvac-1.svg", imageAlt: "시스템에어컨·냉난방 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fac-06", name: "샘플환기 1호", region: "ulsan", area: "울산 남구",
    processes: ["ventilation"], tagline: "주방 후드·환기 덕트 시공", status: "pending",
    image: "images/samples/ventilation-1.svg", imageAlt: "환기·주방후드 현장 샘플 그림 (실제 사진 아님)"
  },

  /* ---------- 주방·욕실·가구 ---------- */
  {
    id: "v-kb-01", name: "샘플주방 1호", region: "seoul", area: "서울 성동",
    processes: ["kitchen"], tagline: "싱크대 전체 교체·상판 포함", status: "sample",
    image: "images/samples/kitchen-1.svg", imageAlt: "싱크대·주방가구 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-kb-02", name: "샘플주방 2호", region: "daegu", area: "대구 달서",
    processes: ["kitchen"], tagline: "도어·상판만 교체하는 부분 시공", status: "sample",
    image: "images/samples/kitchen-2.svg", imageAlt: "싱크대·주방가구 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-kb-03", name: "샘플욕실 1호", region: "gyeonggi", area: "경기 평택",
    processes: ["bathroom"], tagline: "욕실 1개 4일 공정, 방수 포함", status: "sample",
    image: "images/samples/bathroom-1.svg", imageAlt: "욕실 리모델링 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-kb-04", name: "샘플욕실 2호", region: "busan", area: "부산 부산진",
    processes: ["bathroom", "waterproofing", "fixture"], tagline: "도기·수전·타일 한 번에 교체", status: "sample",
    image: "images/samples/bathroom-2.svg", imageAlt: "욕실 리모델링 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-kb-05", name: "샘플가구 1호", region: "seoul", area: "서울 은평",
    processes: ["builtin"], tagline: "붙박이장·신발장 맞춤 제작", status: "sample",
    image: "images/samples/builtin-1.svg", imageAlt: "붙박이장·맞춤가구 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-kb-06", name: "샘플가구 2호", region: "gyeongnam", area: "경남 창원",
    processes: ["builtin"], tagline: "드레스룸·팬트리 수납 설계", status: "pending",
    image: "images/samples/builtin-2.svg", imageAlt: "붙박이장·맞춤가구 현장 샘플 그림 (실제 사진 아님)"
  },

  /* ---------- 마감·클리닝·종합 ---------- */
  {
    id: "v-fin-01", name: "샘플청소 1호", region: "seoul", area: "서울 전체",
    processes: ["cleaning"], tagline: "준공청소·입주청소 2인 팀", status: "sample",
    image: "images/samples/cleaning-1.svg", imageAlt: "입주청소·준공청소 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-02", name: "샘플청소 2호", region: "jeju", area: "제주 제주시",
    processes: ["cleaning"], tagline: "이사 전후 청소, 제주 전지역", status: "sample",
    image: "images/samples/cleaning-2.svg", imageAlt: "입주청소·준공청소 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-07", name: "샘플청소 3호", region: "jeonnam", area: "전남 순천",
    processes: ["cleaning", "grout-coating"], tagline: "준공청소·줄눈 마감, 순천·여수", status: "sample",
    image: "images/samples/cleaning-3.svg", imageAlt: "입주청소·준공청소 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-03", name: "샘플줄눈 1호", region: "gyeonggi", area: "경기 광명",
    processes: ["grout-coating"], tagline: "욕실 줄눈 보수·코팅", status: "sample",
    image: "images/samples/grout-coating-1.svg", imageAlt: "줄눈·코팅 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-04", name: "샘플종합 1호", region: "seoul", area: "서울·경기",
    processes: ["turnkey"], tagline: "설계·시공·마감 총괄 턴키", status: "sample",
    image: "images/samples/turnkey-1.svg", imageAlt: "턴키·종합인테리어 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-05", name: "샘플종합 2호", region: "jeonbuk", area: "전북 전주",
    processes: ["turnkey"], tagline: "구축 아파트 리모델링 종합", status: "pending",
    image: "images/samples/turnkey-2.svg", imageAlt: "턴키·종합인테리어 현장 샘플 그림 (실제 사진 아님)"
  },
  {
    id: "v-fin-06", name: "샘플종합 3호", region: "gyeongbuk", area: "경북 구미",
    processes: ["turnkey"], tagline: "상가·오피스 상업공간 종합 시공", status: "pending",
    image: "images/samples/turnkey-3.svg", imageAlt: "턴키·종합인테리어 현장 샘플 그림 (실제 사진 아님)"
  }
];

/* 입점 신청 시 받을 항목 (입점 안내 화면 표) */
window.JOIN_FIELDS = [
  { label: "업체명 / 대표자명", note: "사업자등록증상 상호와 동일하게" },
  { label: "사업자등록번호", note: "개인사업자·법인 모두 가능" },
  { label: "주력 공정", note: "25개 세부 공정 중 최대 5개까지" },
  { label: "서비스 지역", note: "17개 시·도 중 선택, 시·군·구 표기 가능" },
  { label: "연락처", note: "게시에 동의한 대표 번호 1개" },
  { label: "한 줄 소개", note: "30자 이내, 과장·최상급 표현은 사용하지 않음" },
  { label: "배너 이미지", note: "프리미엄 1200×300px / 카드 640×360px (JPG·PNG)" },
  { label: "개인정보 게시 동의", note: "동의서(서면·전자) 확인 후 게시" }
];

/* 입점 제안 문구 (복사 버튼용) */
window.JOIN_PROPOSAL = [
  "안녕하세요, 인테리어 공정별 업체 안내 포털 '셀프픽'입니다.",
  "",
  "셀프픽은 철거부터 입주청소까지 25개 세부 공정별로 업체를 소개하는 정보 사이트입니다. 이용자가 원하는 공정과 지역을 고르면 해당 업체 목록이 바로 나오는 구조라, 공정 하나를 전문으로 하는 업체에 특히 유리합니다.",
  "",
  "[입점 안내]",
  "· 등록비·수수료 없이 무료로 소개해 드립니다. (현재 시범 운영 기간)",
  "· 업체명, 서비스 지역, 주력 공정, 한 줄 소개, 대표 연락처 1개만 있으면 등록됩니다.",
  "· 프리미엄 배너(목록 상단)는 시범 기간 동안 별도 비용 없이 순환 노출됩니다.",
  "· 게시되는 정보는 업체가 직접 확인하고 동의한 내용만 올라갑니다.",
  "· 언제든 수정·삭제를 요청하실 수 있고, 요청 후 영업일 2일 안에 반영합니다.",
  "",
  "[진행 순서]",
  "1) 아래 항목을 회신  2) 담당자 확인 및 동의서 안내  3) 소개 문구·배너 확정  4) 게시",
  "",
  "[회신 항목]",
  "① 업체명/대표자명 ② 사업자등록번호 ③ 주력 공정(최대 5개) ④ 서비스 지역 ⑤ 대표 연락처 ⑥ 한 줄 소개(30자 이내) ⑦ 배너 이미지(선택)",
  "",
  "문의: 셀프픽 입점 담당 (평일 10:00~18:00)",
  "* 본 문구는 시안용 예시입니다. 실제 발송 전 사업자 정보·연락처를 확인해 주세요."
].join("\n");

/* 배너 규격 (입점 안내 표) */
window.BANNER_SPECS = [
  { type: "프리미엄 상단 배너", size: "1200 × 300 px", ratio: "4:1", weight: "300KB 이하", where: "공정·지역 목록 최상단" },
  { type: "일반 업체 카드", size: "640 × 360 px", ratio: "16:9", weight: "200KB 이하", where: "목록 카드 상단 이미지" },
  { type: "가이드 하단 배너", size: "970 × 250 px", ratio: "약 3.9:1", weight: "250KB 이하", where: "공정 가이드 본문 하단" },
  { type: "모바일 카드", size: "640 × 360 px", ratio: "16:9", weight: "200KB 이하", where: "모바일 목록 (자동 축소)" }
];
