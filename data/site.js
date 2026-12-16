/* =========================================================
   셀프픽 — 사이트 기본 설정
   브랜드명·연락처·문구를 바꾸려면 이 파일만 수정하면 됩니다.
   ========================================================= */

window.SITE = {
  brand: "셀프픽",
  brandEn: "SELFPICK",
  tagline: "전국 인테리어 공정별 업체 안내",
  description:
    "철거부터 입주청소까지, 공정별로 업체를 찾고 비교하는 전국 인테리어 정보 포털입니다.",
  // 배포 주소 (끝에 / 포함). canonical·sitemap·구조화 데이터의 절대 주소에 쓰입니다.
  // 자체 도메인으로 옮기면 이 값만 바꾸고 `node scripts/build.mjs` 를 다시 실행하세요.
  siteUrl: "https://hanjinback96-oss.github.io/selfpick/",
  // 실제 운영 시 바꿀 값 (시안에서는 예시 주소)
  contactEmail: "hanjinback96@gmail.com",
  // 입점 신청 폼 수신 방법
  // - endpoint: 외부 폼 수신 서비스 주소(예: Formspree 등). 비워 두면 '메일 앱으로 보내기'로 동작합니다.
  // - provider: 그 서비스 이름. 개인정보처리방침의 '위탁' 문구에 그대로 표시됩니다.
  joinForm: {
    endpoint: "",
    provider: ""
  },
  contactHours: "평일 10:00 ~ 18:00 (점심 12:00 ~ 13:00)",
  kakaoChannel: "@셀프픽 (예시)",
  // 하단 표기
  operatorNote: "본 사이트는 시안(데모) 버전입니다. 등록된 업체 정보는 전부 샘플입니다.",
  updatedAt: "2026-12-15",
  // 애드센스
  // - 심사 신청: enabled 를 true 로, client 에 실제 게시자 ID(ca-pub-…)를 넣고 빌드하면
  //   모든 페이지 <head> 에 AdSense 스크립트, 사이트 루트에 ads.txt 가 생성됩니다.
  // - 광고 단위를 만든 뒤 slots 에 단위 ID를 넣으면 adSlot() 자리에 실제 광고가 들어갑니다.
  //   (값이 빈 자리는 광고를 넣지 않습니다)
  adsense: {
    enabled: false,
    client: "ca-pub-0000000000000000",
    slots: {
      top: "",
      listTop: "",
      listMiddle: "",
      guideBottom: "",
      sidebar: ""
    }
  },
  // 광고 자리 시안(점선 상자) 표시. 심사·운영 중에는 false 로 둡니다.
  // true 로 바꾸면 시안 상자와 헤더의 '광고 자리 숨기기' 버튼이 나타납니다(배치 확인용).
  showAdPlaceholders: false
};
