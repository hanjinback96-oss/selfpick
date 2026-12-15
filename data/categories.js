/* =========================================================
   공정모아 — 지역 · 공정 분류 데이터
   - window.REGIONS: 전국 17개 시·도 (+ 전체)
   - window.CATEGORIES: 6대 대분류 / 25개 세부 공정
   세부 공정을 추가·삭제하려면 processes 배열만 고치면 됩니다.
   (id는 URL(#/process/xxx)과 배너 데이터 연결에 쓰이므로 영문 소문자·하이픈으로)
   ========================================================= */

window.REGIONS = [
  { code: "all",    name: "전체",  short: "전체" },
  { code: "seoul",  name: "서울",  short: "서울" },
  { code: "gyeonggi", name: "경기", short: "경기" },
  { code: "incheon", name: "인천", short: "인천" },
  { code: "busan",  name: "부산",  short: "부산" },
  { code: "daegu",  name: "대구",  short: "대구" },
  { code: "daejeon", name: "대전", short: "대전" },
  { code: "gwangju", name: "광주", short: "광주" },
  { code: "ulsan",  name: "울산",  short: "울산" },
  { code: "sejong", name: "세종",  short: "세종" },
  { code: "gangwon", name: "강원", short: "강원" },
  { code: "chungbuk", name: "충북", short: "충북" },
  { code: "chungnam", name: "충남", short: "충남" },
  { code: "jeonbuk", name: "전북", short: "전북" },
  { code: "jeonnam", name: "전남", short: "전남" },
  { code: "gyeongbuk", name: "경북", short: "경북" },
  { code: "gyeongnam", name: "경남", short: "경남" },
  { code: "jeju",   name: "제주",  short: "제주" }
];

window.CATEGORIES = [
  {
    id: "demolition",
    name: "철거·기초",
    icon: "🧱",
    summary: "공사를 시작하는 단계. 철거 범위와 폐기물 처리, 바탕면 정리까지 한 번에 정리합니다.",
    processes: [
      {
        id: "general-demolition",
        name: "일반철거",
        summary: "전체 철거, 골조 손상 없이 마감재를 걷어내는 기본 공정",
        keywords: ["전체철거", "내부철거", "철거비용"]
      },
      {
        id: "floor-demolition",
        name: "마루철거",
        summary: "기존 마루·장판·합판 바닥을 걷어내고 바탕을 정리하는 공정",
        keywords: ["마루철거", "장판철거", "바닥철거"]
      },
      {
        id: "partial-demolition",
        name: "부분철거·폐기물",
        summary: "욕실·주방 등 일부만 철거하고 폐기물을 반출·처리하는 공정",
        keywords: ["부분철거", "폐기물처리", "폐기물반출"]
      },
      {
        id: "waterproofing",
        name: "방수·미장",
        summary: "욕실·베란다 방수와 벽체 미장으로 다음 공정의 바탕을 만드는 공정",
        keywords: ["욕실방수", "미장", "바탕정리"]
      }
    ]
  },
  {
    id: "wood-metal",
    name: "목공·금속·창호",
    icon: "🪵",
    summary: "집의 뼈대와 선을 만드는 단계. 가벽·몰딩, 창호, 중문, 금속 마감을 다룹니다.",
    processes: [
      {
        id: "carpentry",
        name: "목공(몰딩·가벽·아트월)",
        summary: "천장·가벽·몰딩·아트월 등 목재로 공간 구조와 선을 잡는 공정",
        keywords: ["목공", "가벽", "몰딩", "아트월"]
      },
      {
        id: "window-frame",
        name: "샷시·창호",
        summary: "창호 교체·신규 시공으로 단열과 방음, 채광을 개선하는 공정",
        keywords: ["샷시", "창호교체", "이중창"]
      },
      {
        id: "partition-door",
        name: "중문·폴딩도어",
        summary: "현관 중문, 거실 폴딩도어로 공간을 나누고 냉·난방 손실을 줄이는 공정",
        keywords: ["중문", "폴딩도어", "슬라이딩도어"]
      },
      {
        id: "door-frame",
        name: "문·문틀 교체",
        summary: "방문·욕실문과 문틀을 교체해 마감과 방음을 함께 잡는 공정",
        keywords: ["문교체", "문틀", "도어"]
      },
      {
        id: "metal-glass",
        name: "금속·유리",
        summary: "난간·핸드레일·유리 파티션 등 금속과 유리로 마감하는 공정",
        keywords: ["금속공사", "유리파티션", "난간"]
      }
    ]
  },
  {
    id: "surface",
    name: "바닥·벽면·도장",
    icon: "🎨",
    summary: "눈에 보이는 면을 만드는 단계. 도배, 마루, 타일, 필름, 도장이 여기에 속합니다.",
    processes: [
      {
        id: "wallpaper",
        name: "도배(실크·합지)",
        summary: "실크·합지 도배로 벽과 천장 마감을 새로 하는 공정",
        keywords: ["도배", "실크도배", "합지도배", "도배비용"]
      },
      {
        id: "flooring",
        name: "마루(강마루·원목·장판)",
        summary: "강마루·원목·장판 중 예산과 용도에 맞춰 바닥을 시공하는 공정",
        keywords: ["강마루", "원목마루", "장판", "바닥시공"]
      },
      {
        id: "tile",
        name: "타일(욕실·현관·주방)",
        summary: "욕실·현관·주방의 타일을 붙이고 줄눈까지 마무리하는 공정",
        keywords: ["욕실타일", "현관타일", "주방타일", "타일시공"]
      },
      {
        id: "interior-film",
        name: "인테리어 필름",
        summary: "문·몰딩·싱크대 상판 등 기존 자재 위에 필름을 씌우는 부분 시공",
        keywords: ["인테리어필름", "필름시공", "문필름"]
      },
      {
        id: "paint",
        name: "페인트·탄성코트",
        summary: "벽체 페인트와 외벽 탄성코트로 색과 방수 성능을 함께 잡는 공정",
        keywords: ["페인트", "탄성코트", "벽도장"]
      }
    ]
  },
  {
    id: "facility",
    name: "설비·전기·조명",
    icon: "💡",
    summary: "보이지 않는 배선·배관과 조명을 정리하는 단계. 누수·전기 용량 점검이 핵심입니다.",
    processes: [
      {
        id: "electric-light",
        name: "전기·조명(배선·매입등)",
        summary: "콘센트·스위치 증설, 배선 정리와 매입등·간접조명 시공",
        keywords: ["전기공사", "매입등", "간접조명", "콘센트증설"]
      },
      {
        id: "plumbing",
        name: "설비·배관·누수",
        summary: "급수·배수 배관 교체와 누수 탐지·보수 작업",
        keywords: ["배관교체", "누수탐지", "설비공사"]
      },
      {
        id: "hvac",
        name: "시스템에어컨·냉난방",
        summary: "시스템에어컨 배관 매립과 실내기 설치, 냉난방 설비 정비",
        keywords: ["시스템에어컨", "에어컨설치", "냉난방"]
      },
      {
        id: "ventilation",
        name: "환기·주방후드",
        summary: "환기 덕트와 주방 후드 배기 계통을 잡는 공정",
        keywords: ["환기시스템", "주방후드", "덕트"]
      }
    ]
  },
  {
    id: "kitchen-bath",
    name: "주방·욕실·가구",
    icon: "🚿",
    summary: "사용감이 가장 크게 갈리는 단계. 주방과 욕실, 붙박이 가구를 다룹니다.",
    processes: [
      {
        id: "kitchen",
        name: "싱크대·주방가구",
        summary: "싱크대·상판·수납장을 포함한 주방 전체 교체 또는 부분 교체",
        keywords: ["싱크대교체", "주방인테리어", "주방가구"]
      },
      {
        id: "bathroom",
        name: "욕실 리모델링",
        summary: "도기·수전·타일·방수·환풍기를 한 번에 정리하는 욕실 공사",
        keywords: ["욕실리모델링", "욕실교체", "욕실공사"]
      },
      {
        id: "fixture",
        name: "수전·위생기구 교체",
        summary: "주방·세면 수전, 변기·세면기 등 위생도기를 교체하는 공정",
        keywords: ["수전교체", "변기교체", "세면기", "위생기구"]
      },
      {
        id: "builtin",
        name: "붙박이장·맞춤가구", 
        summary: "치수에 맞춘 붙박이장·신발장·드레스룸 등 맞춤 가구 시공",
        keywords: ["붙박이장", "맞춤가구", "드레스룸"]
      }
    ]
  },
  {
    id: "finish",
    name: "마감·클리닝·종합",
    icon: "✨",
    summary: "공사의 마무리 단계. 청소와 줄눈, 코팅으로 완성도를 올립니다.",
    processes: [
      {
        id: "cleaning",
        name: "입주청소·준공청소",
        summary: "공사 분진과 오염을 정리하는 준공청소, 입주 전 최종 청소",
        keywords: ["입주청소", "준공청소", "이사청소"]
      },
      {
        id: "grout-coating",
        name: "줄눈·코팅",
        summary: "욕실·주방 줄눈 보수와 상판·바닥 코팅으로 오염을 줄이는 마감",
        keywords: ["줄눈보수", "줄눈시공", "코팅"]
      },
      {
        id: "turnkey",
        name: "턴키·종합인테리어",
        summary: "설계부터 철거·시공·마감까지 한 업체가 총괄하는 종합 공사",
        keywords: ["종합인테리어", "턴키", "아파트리모델링"]
      }
    ]
  }
];

/* 편의: 세부 공정 평면 목록 (id → 정보) */
window.PROCESS_INDEX = (function () {
  var map = {};
  window.CATEGORIES.forEach(function (cat) {
    cat.processes.forEach(function (p) {
      map[p.id] = {
        id: p.id,
        name: p.name,
        summary: p.summary,
        keywords: p.keywords || [],
        categoryId: cat.id,
        categoryName: cat.name
      };
    });
  });
  return map;
})();

window.REGION_INDEX = (function () {
  var map = {};
  window.REGIONS.forEach(function (r) { map[r.code] = r; });
  return map;
})();
