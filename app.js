/* =========================================================
   셀프픽 — 브라우저 동작
   ---------------------------------------------------------
   · 각 페이지는 scripts/build.mjs 가 미리 만든 정적 HTML입니다.
     (/, /vendors/, /category/<id>/, /process/<id>/, /guides/, /guide/<slug>/, /join/)
   · 이 파일은 그 위에서 동작만 붙입니다:
     지역·검색 필터, 광고 자리 토글, 약관 모달, 문구 복사, 예전 #/ 주소 이동.
   · 화면 HTML은 views.js(window.SP)가 만듭니다. 빌드와 같은 함수를 씁니다.
   · 페이지 정보는 <body data-route data-id data-root> 에서 읽습니다.
   ========================================================= */
(function () {
  "use strict";

  var SP = window.SP;
  var body = document.body;
  var route = { name: body.getAttribute("data-route") || "home", id: body.getAttribute("data-id") || undefined };
  SP.setRoot(body.getAttribute("data-root") || "");

  /* ---------------- 예전 해시 주소 이동 (#/guide/x → guide/x/) ---------------- */
  function redirectLegacyHash() {
    var legacy = SP.legacyHashPath(location.hash);
    if (legacy === null) return false;
    location.replace(SP.link(legacy));
    return true;
  }
  window.addEventListener("hashchange", redirectLegacyHash);
  if (redirectLegacyHash()) return;

  /* ---------------- 상태 ---------------- */
  var params = new URLSearchParams(location.search);
  var state = {
    region: window.REGION_INDEX[params.get("region")] ? params.get("region") : "all",
    q: (params.get("q") || "").trim(),
    ad: !!(window.SITE && window.SITE.showAdPlaceholders)
  };

  var $app = document.getElementById("app");
  var $filterBar = document.getElementById("filterBar");
  var $regionChips = document.getElementById("regionChips");
  var $search = document.getElementById("searchInput");
  var $adToggle = document.getElementById("adToggle");
  var $modal = document.getElementById("modal");
  var $modalTitle = document.getElementById("modalTitle");
  var $modalBody = document.getElementById("modalBody");

  var esc = SP.esc;

  /* ---------------- 약관·정책 ---------------- */
  var POLICY = {
    terms: {
      title: "이용약관",
      body:
        "<h3>제1조 (목적)</h3><p>본 약관은 셀프픽(이하 '사이트')가 제공하는 인테리어 공정별 업체 정보 안내 서비스의 이용 조건과 절차를 정하는 것을 목적으로 합니다.</p>" +
        "<h3>제2조 (서비스의 성격)</h3><p>사이트는 업체 정보를 소개하는 <strong>정보 제공 서비스</strong>입니다. 사이트는 통신판매중개 또는 공사 계약의 당사자가 아니며, 이용자와 업체 간에 체결된 견적·계약·시공에 관여하지 않습니다.</p>" +
        "<h3>제3조 (정보의 정확성)</h3><p>게시된 업체 정보는 업체가 제공하고 확인한 내용을 바탕으로 하며, 사이트는 그 정확성·최신성을 보증하지 않습니다. 이용자는 계약 전 업체에 직접 확인해야 합니다.</p>" +
        "<h3>제4조 (게시 중단)</h3><p>업체는 언제든지 자신의 정보 게시 중단을 요청할 수 있고, 사이트는 요청을 받은 날부터 영업일 2일 이내에 게시를 중단합니다.</p>" +
        "<h3>제5조 (금지 행위)</h3><p>이용자는 다음 행위를 해서는 안 됩니다. ① 게시된 정보를 무단으로 수집·복제하는 행위 ② 허위 정보를 게시하도록 요청하는 행위 ③ 사이트의 운영을 방해하는 행위</p>" +
        "<h3>제6조 (광고)</h3><p>사이트는 운영 비용 충당을 위해 제3자 광고를 게재할 수 있으며, 광고 영역은 '광고' 표시로 구분합니다.</p>" +
        "<h3>제7조 (준거법)</h3><p>본 약관은 대한민국 법령에 따릅니다.</p>" +
        "<p style='color:#7b8798;font-size:12.5px'>※ 본 문서는 시안용 초안입니다. 실제 운영 전 법률 검토가 필요합니다.</p>"
    },
    privacy: {
      title: "개인정보처리방침",
      body:
        "<h3>1. 수집하는 개인정보</h3><p>사이트는 회원가입 기능을 운영하지 않으며, 이용자의 개인정보를 직접 수집하지 않습니다. 다만 입점 문의 과정에서 업체 담당자의 이름·연락처·사업자 정보를 받을 수 있습니다.</p>" +
        "<h3>2. 업체 정보 게시와 동의</h3><p>업체의 상호·연락처·서비스 지역 등은 <strong>업체의 사전 동의를 받은 경우에만</strong> 게시합니다. 동의는 서면 또는 전자 방식으로 받으며, 동의 철회 시 지체 없이 게시를 중단하고 해당 정보를 삭제합니다.</p>" +
        "<h3>3. 개인정보의 이용 목적</h3><p>입점 문의 응대, 게시 정보의 확인·수정, 게시 중단 요청 처리에만 이용합니다.</p>" +
        "<h3>4. 보유 및 파기</h3><p>입점 문의 기록은 처리 완료 후 1년간 보관 뒤 파기하며, 게시 중단 요청이 있으면 즉시 파기합니다.</p>" +
        "<h3>5. 제3자 제공</h3><p>이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 광고 게재를 위해 Google 등 제3자 광고 사업자가 쿠키를 사용할 수 있습니다.</p>" +
        "<h3>6. 쿠키 및 광고</h3><p>사이트는 화면 설정(광고 자리 표시 여부 등)을 브라우저에 저장할 수 있습니다. Google AdSense 등 제3자 광고 사업자는 이용자의 관심에 기반한 광고를 위해 쿠키를 사용할 수 있으며, 이는 브라우저 설정에서 거부할 수 있습니다.</p>" +
        "<h3>7. 이용자의 권리</h3><p>이용자 및 업체는 언제든지 자신의 정보 열람·정정·삭제·게시 중단을 요청할 수 있습니다.</p>" +
        "<h3>8. 문의처</h3><p>개인정보 관련 문의는 사이트의 입점·제휴 문의 채널로 접수해 주세요.</p>" +
        "<p style='color:#7b8798;font-size:12.5px'>※ 본 문서는 시안용 초안입니다. 실제 운영 전 법률 검토가 필요합니다.</p>"
    }
  };

  function openModal(key) {
    var p = POLICY[key];
    if (!p) return;
    $modalTitle.textContent = p.title;
    $modalBody.innerHTML = p.body;
    $modal.hidden = false;
    document.body.style.overflow = "hidden";
    $modal.querySelector(".modal-close").focus();
  }

  function closeModal() {
    $modal.hidden = true;
    document.body.style.overflow = "";
  }

  /* ---------------- 렌더 ---------------- */
  function renderFilterBar() {
    var show = SP.hasFilter(route);
    $filterBar.hidden = !show;
    if (!show) return;
    $regionChips.innerHTML = SP.regionChipsHTML(route, state);
    if ($search.value !== state.q) $search.value = state.q;
  }

  /* 필터 상태를 주소(?region=&q=)에 남겨 새로고침·공유 시 유지 */
  function syncUrl() {
    if (!window.history || !history.replaceState) return;
    var p = new URLSearchParams();
    if (state.region !== "all") p.set("region", state.region);
    if (state.q) p.set("q", state.q);
    var qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  function render() {
    $app.innerHTML = SP.renderRoute(route, state);
    renderFilterBar();
    applyAdVisibility();
  }

  function applyAdVisibility() {
    document.querySelectorAll("[data-ad]").forEach(function (el) {
      el.hidden = !state.ad;
    });
    $adToggle.setAttribute("aria-pressed", state.ad ? "true" : "false");
    $adToggle.textContent = state.ad ? "광고 자리 숨기기" : "광고 자리 보기";
  }

  /* ---------------- 이벤트 ---------------- */
  document.addEventListener("click", function (e) {
    var t = e.target;

    // 지역 칩
    var regionBtn = t.closest("[data-region]");
    if (regionBtn) {
      state.region = regionBtn.getAttribute("data-region");
      render();
      syncUrl();
      return;
    }

    // 모달 열기/닫기
    if (t.closest("[data-modal]")) {
      openModal(t.closest("[data-modal]").getAttribute("data-modal"));
      return;
    }
    if (t.closest("[data-close]")) {
      closeModal();
      return;
    }

    // 문구 복사
    if (t.closest("#copyProposal")) {
      var btn = t.closest("#copyProposal");
      var text = document.getElementById("proposalText").value;
      var done = function () {
        btn.textContent = "복사됨 ✓";
        btn.classList.add("done");
        setTimeout(function () { btn.textContent = "문구 복사"; btn.classList.remove("done"); }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
      return;
    }
  });

  function fallbackCopy(text, done) {
    var ta = document.getElementById("proposalText");
    ta.select();
    try { document.execCommand("copy"); done(); } catch (err) { /* 무시 */ }
    ta.setSelectionRange(0, 0);
  }

  $adToggle.addEventListener("click", function () {
    state.ad = !state.ad;
    applyAdVisibility();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$modal.hidden) closeModal();
  });

  // 검색 (필터 바)
  var searchTimer = null;
  $search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    var v = $search.value;
    searchTimer = setTimeout(function () {
      state.q = v.trim();
      render();
      syncUrl();
      var el = document.getElementById("searchInput");
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }, 260);
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    state.region = "all";
    state.q = "";
    render();
    syncUrl();
  });

  // 히어로 검색은 일반 폼 제출(GET vendors/?q=…)로 동작하므로 별도 처리 없음

  /* ---------------- 시작 ---------------- */
  function syncHeaderHeight() {
    var h = document.querySelector(".site-header").offsetHeight;
    document.documentElement.style.setProperty("--header-h", h + "px");
  }

  function boot() {
    // 페이지 HTML은 이미 기본 상태(전체 지역·검색 없음)로 그려져 있습니다.
    // 주소에 필터가 있을 때만 다시 그립니다.
    if (state.region !== "all" || state.q) render();
    else { renderFilterBar(); applyAdVisibility(); }
    syncHeaderHeight();
  }

  window.addEventListener("resize", syncHeaderHeight);
  window.addEventListener("load", syncHeaderHeight);

  boot();
})();
