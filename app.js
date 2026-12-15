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

  /* ---------------- 입점 신청 폼 ---------------- */
  var joinForm = document.getElementById("joinForm");
  if (joinForm) setupJoinForm(joinForm);

  function setupJoinForm(form) {
    var max = SP.JOIN_MAX_PROCESSES || 5;
    var msg = document.getElementById("joinMsg");
    var site = window.SITE || {};
    var jf = site.joinForm || {};

    // 공정 최대 개수 제한
    form.addEventListener("change", function (e) {
      if (e.target.name !== "processes") return;
      var checked = form.querySelectorAll('input[name="processes"]:checked');
      if (checked.length > max) {
        e.target.checked = false;
        showMsg("주력 공정은 최대 " + max + "개까지 고를 수 있습니다.", "error");
      }
    });

    // 글자 수
    form.querySelectorAll("[data-count-for]").forEach(function (c) {
      var input = document.getElementById(c.getAttribute("data-count-for"));
      var update = function () { c.textContent = input.value.length + "/" + input.maxLength; };
      input.addEventListener("input", update);
      update();
    });

    // 사업자등록번호·전화번호 자동 하이픈
    var bizno = form.querySelector("#f-bizno");
    bizno.addEventListener("input", function () {
      var d = bizno.value.replace(/\D/g, "").slice(0, 10);
      bizno.value = d.length > 5 ? d.slice(0, 3) + "-" + d.slice(3, 5) + "-" + d.slice(5)
        : d.length > 3 ? d.slice(0, 3) + "-" + d.slice(3) : d;
    });
    var phone = form.querySelector("#f-phone");
    phone.addEventListener("input", function () {
      var d = phone.value.replace(/\D/g, "").slice(0, 11);
      if (/^02/.test(d)) {
        phone.value = d.length > 6 ? d.slice(0, 2) + "-" + d.slice(2, d.length - 4) + "-" + d.slice(-4)
          : d.length > 2 ? d.slice(0, 2) + "-" + d.slice(2) : d;
      } else {
        phone.value = d.length > 7 ? d.slice(0, 3) + "-" + d.slice(3, d.length - 4) + "-" + d.slice(-4)
          : d.length > 3 ? d.slice(0, 3) + "-" + d.slice(3) : d;
      }
    });

    function showMsg(text, kind, extraHTML) {
      msg.className = "form-msg" + (kind ? " is-" + kind : "");
      msg.innerHTML = esc(text) + (extraHTML || "");
    }

    function values(name) {
      return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
    }

    function validate() {
      form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });
      var v = function (id) { return form.querySelector("#" + id).value.trim(); };
      var errors = [];
      var mark = function (id, text) { errors.push({ id: id, text: text }); };
      if (!v("f-company")) mark("f-company", "업체명을 적어 주세요.");
      if (!v("f-owner")) mark("f-owner", "대표자명을 적어 주세요.");
      if (!/^\d{3}-\d{2}-\d{5}$/.test(v("f-bizno"))) mark("f-bizno", "사업자등록번호 10자리를 확인해 주세요.");
      if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(v("f-phone"))) mark("f-phone", "연락처 형식을 확인해 주세요. (예: 010-1234-5678)");
      if (v("f-email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("f-email"))) mark("f-email", "이메일 형식을 확인해 주세요.");
      if (!v("f-intro")) mark("f-intro", "한 줄 소개를 적어 주세요.");
      if (!values("processes").length) mark("f-processes", "주력 공정을 1개 이상 골라 주세요.");
      if (!values("regions").length) mark("f-regions", "서비스 지역을 1곳 이상 골라 주세요.");
      if (!form.querySelector("#f-consent").checked) mark("f-consent", "개인정보 수집·이용에 동의해야 신청할 수 있습니다.");
      errors.forEach(function (er) {
        var el = form.querySelector("#" + er.id);
        (el.closest(".field") || el.closest(".consent-box") || el).classList.add("is-invalid");
      });
      return errors;
    }

    function summary() {
      var v = function (id) { return form.querySelector("#" + id).value.trim(); };
      return [
        "[셀프픽 입점 신청]",
        "업체명: " + v("f-company"),
        "대표자명: " + v("f-owner"),
        "사업자등록번호: " + v("f-bizno"),
        "게시용 대표 연락처: " + v("f-phone"),
        "회신 이메일: " + (v("f-email") || "-"),
        "한 줄 소개: " + v("f-intro"),
        "주력 공정: " + values("processes").join(", "),
        "서비스 지역: " + values("regions").join(", ") + (v("f-area") ? " (" + v("f-area") + ")" : ""),
        "추가 문의: " + (v("f-message") || "-"),
        "개인정보 수집·이용 동의: 동의함",
        "",
        "※ 신청서만으로는 게시되지 않으며, 게시 동의서 확인 후 게시됩니다."
      ].join("\n");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var errors = validate();
      if (errors.length) {
        showMsg(errors[0].text + (errors.length > 1 ? " 외 " + (errors.length - 1) + "개 항목을 확인해 주세요." : ""), "error");
        var first = form.querySelector("#" + errors[0].id);
        var focusable = first.matches("input,textarea") ? first : first.querySelector("input");
        if (focusable) focusable.focus();
        return;
      }
      if (form.querySelector('input[name="_gotcha"]').value) return;   // 스팸 봇

      var text = summary();
      if (jf.endpoint) {
        var btn = form.querySelector(".submit-btn");
        btn.disabled = true;
        showMsg("보내는 중입니다…", "");
        var data = new FormData(form);
        data.set("processes", values("processes").join(", "));
        data.set("regions", values("regions").join(", "));
        data.set("_subject", "[셀프픽] 입점 신청 — " + form.querySelector("#f-company").value.trim());
        fetch(jf.endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            form.reset();
            form.querySelectorAll("[data-count-for]").forEach(function (c) { c.textContent = "0/" + JOIN_INTRO_MAX(); });
            showMsg("신청이 접수되었습니다. 영업일 2일 안에 연락드리고, 게시 동의서를 안내해 드립니다.", "ok");
          })
          .catch(function () {
            showMsg("전송에 실패했습니다. 아래 내용을 복사해 " + (site.contactEmail || "") + " 로 보내 주세요.", "error", copyBlock(text));
          })
          .then(function () { btn.disabled = false; });
      } else {
        var to = site.contactEmail || "";
        var href = "mailto:" + to + "?subject=" + encodeURIComponent("[셀프픽] 입점 신청 — " + form.querySelector("#f-company").value.trim()) +
          "&body=" + encodeURIComponent(text);
        showMsg("메일 앱에서 내용을 확인하고 보내 주세요. 메일 앱이 열리지 않으면 아래 내용을 복사해 " + to + " 로 보내 주세요.", "ok", copyBlock(text));
        location.href = href;
      }
    });

    function JOIN_INTRO_MAX() { return form.querySelector("#f-intro").maxLength; }

    function copyBlock(text) {
      return '<textarea class="proposal-text form-copy" id="joinCopy" readonly>' + esc(text) + "</textarea>" +
        '<button type="button" class="copy-btn" id="joinCopyBtn">내용 복사</button>';
    }

    msg.addEventListener("click", function (e) {
      if (!e.target.closest("#joinCopyBtn")) return;
      var ta = document.getElementById("joinCopy");
      var btn = e.target.closest("#joinCopyBtn");
      var done = function () { btn.textContent = "복사됨 ✓"; setTimeout(function () { btn.textContent = "내용 복사"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); });
      else { ta.select(); try { document.execCommand("copy"); done(); } catch (err) { /* 무시 */ } }
    });
  }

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
