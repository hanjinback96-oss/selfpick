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

  function openModal(key) {
    // 약관 원문은 views.js 의 POLICY (정적 페이지 /terms/ · /privacy/ 와 공용)
    var p = SP.policyFull(key);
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
    loadLiveAds();
  }

  /* 실제 광고(SITE.adsense.enabled)일 때 새로 그려진 광고 칸을 채웁니다 */
  function loadLiveAds() {
    document.querySelectorAll("ins.adsbygoogle:not([data-adsbygoogle-status])").forEach(function () {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (err) { /* 광고 차단 등 무시 */ }
    });
  }

  function applyAdVisibility() {
    document.querySelectorAll("[data-ad]").forEach(function (el) {
      el.hidden = !state.ad;
    });
    if (!$adToggle) return;   // 광고 자리 시안을 끈 배포에서는 토글 버튼이 없습니다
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
      // 푸터 링크는 실제 페이지(/terms/, /privacy/)로도 연결되지만, 클릭하면 모달로 바로 보여 줍니다.
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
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

  if ($adToggle) {
    $adToggle.addEventListener("click", function () {
      state.ad = !state.ad;
      applyAdVisibility();
    });
  }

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
    else { renderFilterBar(); applyAdVisibility(); loadLiveAds(); }
    syncHeaderHeight();
  }

  window.addEventListener("resize", syncHeaderHeight);
  window.addEventListener("load", syncHeaderHeight);

  boot();
})();
