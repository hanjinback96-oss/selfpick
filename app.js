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
    markPickedCards();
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

  /* ---------------- 일정표 저장소 (일정표·업체 담기 공용) ----------------
     키 하나에 { start, skipWeekend, items: { <공정 id>: { on, days, start, memo, vendor } } } 를 둡니다.
     업체를 담거나 뺄 때는 vendor 만 바꾸고 나머지(날짜·메모)는 그대로 둡니다. */
  var SCHED_KEY = "selfpick.schedule.v1";
  function readSched() {
    var st = { start: "", skipWeekend: false, items: {} };
    try {
      var parsed = JSON.parse(localStorage.getItem(SCHED_KEY) || "null");
      if (parsed && typeof parsed === "object") st = Object.assign(st, parsed);
    } catch (e) { /* 저장소를 쓸 수 없음 */ }
    if (!st.items || typeof st.items !== "object") st.items = {};
    return st;
  }
  function writeSched(st) {
    try { localStorage.setItem(SCHED_KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }
  function vendorById(id) {
    for (var i = 0; i < window.VENDORS.length; i++) if (window.VENDORS[i].id === id) return window.VENDORS[i];
    return null;
  }
  function pickedVendorIds() {
    var items = readSched().items, out = {};
    Object.keys(items).forEach(function (pid) { var v = items[pid] && items[pid].vendor; if (v) (out[v] = out[v] || []).push(pid); });
    return out;
  }

  /* 업체 목록: 일정표에 담은 업체 카드에 표시 */
  function markPickedCards() {
    var picked = pickedVendorIds();
    document.querySelectorAll("[data-vendor]").forEach(function (card) {
      if (card.hasAttribute("data-pick")) return;
      var procs = picked[card.getAttribute("data-vendor")];
      card.classList.toggle("is-picked", !!procs);
      var old = card.querySelector(".picked-tag");
      if (old) old.remove();
      if (!procs) return;
      var tag = document.createElement("a");
      tag.className = "picked-tag";
      tag.href = SP.link("schedule/#proc-" + procs[0]);
      tag.textContent = "✓ 내 일정표에 담음";
      var host = card.querySelector(".vendor-badges") || card.querySelector(".premium-body");
      if (host) host.insertBefore(tag, host.firstChild);
    });
  }

  /* 업체 상세: 일정에 담기 / 빼기 / 바꾸기 */
  function setupPick(box) {
    var vid = box.getAttribute("data-vendor");
    var me = vendorById(vid);
    var msg = box.querySelector(".vd-pick-msg");
    var btns = Array.prototype.slice.call(box.querySelectorAll(".pick-btn"));
    function procName(id) { return (window.PROCESS_INDEX[id] || {}).name || id; }
    // 받침 유무로 조사 고르기 (을/를, 으로/로)
    function josa(word, withB, noB) {
      var c = word.charCodeAt(word.length - 1) - 0xac00;
      if (c < 0 || c > 11171) return word + (withB === "으로" ? "(으)로" : "을(를)");
      var jong = c % 28;
      if (withB === "으로") return word + (jong === 0 || jong === 8 ? "로" : "으로");
      return word + (jong ? withB : noB);
    }

    function paint() {
      var items = readSched().items;
      btns.forEach(function (b) {
        var pid = b.getAttribute("data-proc");
        var cur = items[pid] && items[pid].vendor;
        var other = cur && cur !== vid ? vendorById(cur) : null;
        var mine = cur === vid;
        b.setAttribute("aria-pressed", mine ? "true" : "false");
        b.classList.toggle("is-on", mine);
        b.classList.toggle("is-swap", !!other);
        b.querySelector(".pick-ico").textContent = mine ? "✓" : other ? "⇄" : "＋";
        b.querySelector(".pick-txt").textContent = mine ? procName(pid) + " 일정에 담김" :
          other ? procName(pid) + ": " + other.name + " 대신 담기" : procName(pid) + " 일정에 담기";
        b.title = mine ? "다시 누르면 일정에서 뺍니다" : "";
      });
    }

    box.addEventListener("click", function (e) {
      var b = e.target.closest(".pick-btn");
      if (!b) return;
      var pid = b.getAttribute("data-proc");
      var st = readSched();
      var it = st.items[pid] || (st.items[pid] = {});
      var prev = it.vendor ? vendorById(it.vendor) : null;
      var text;
      if (it.vendor === vid) {
        delete it.vendor;
        text = procName(pid) + " 일정에서 뺐어요. 날짜·메모는 그대로 있어요.";
      } else {
        it.vendor = vid;
        it.on = true;                       // 꺼 둔 공정이면 일정에 다시 넣음
        text = prev && prev.id !== vid
          ? procName(pid) + " 업체를 " + prev.name + " → " + josa(me.name, "으로", "로") + " 바꿨어요. 날짜·메모는 그대로예요."
          : procName(pid) + " 칸에 " + josa(me.name, "을", "를") + " 담았어요.";
      }
      if (!writeSched(st)) text = "이 브라우저에서는 저장을 쓸 수 없어 일정표에 담지 못했어요.";
      msg.innerHTML = SP.esc(text) + ' <a href="' + SP.link("schedule/#proc-" + pid) + '">일정표에서 보기 ›</a>';
      paint();
    });
    window.addEventListener("storage", function (e) { if (e.key === SCHED_KEY) paint(); });
    paint();
  }
  var pickBox = document.querySelector("[data-pick]");
  if (pickBox) setupPick(pickBox);
  markPickedCards();
  window.addEventListener("storage", function (e) { if (e.key === SCHED_KEY) markPickedCards(); });

  /* ---------------- 공정 일정표 (/schedule/) ---------------- */
  var schedTable = document.querySelector(".sched-table");
  if (schedTable) setupSchedule(schedTable);

  function setupSchedule(table) {
    var KEY = SCHED_KEY;
    var rows = Array.prototype.slice.call(table.querySelectorAll(".sched-row"));
    var $start = document.getElementById("sStart");
    var $skip = document.getElementById("sSkipWeekend");
    var $summary = document.getElementById("sSummary");
    var $saved = document.getElementById("sSaved");
    var $print = document.getElementById("sPrintArea");
    var brandName = (window.SITE && window.SITE.brand) || "셀프픽";

    /* 날짜 도우미 (모두 현지 날짜 기준, 시간대 영향 없음) */
    function parse(s) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
      return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    }
    function fmt(d) {
      return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    }
    function plus(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
    function weekend(d) { var w = d.getDay(); return w === 0 || w === 6; }
    function firstWork(d, skip) { while (skip && weekend(d)) d = plus(d, 1); return d; }
    function endOf(start, days, skip) {
      var d = start, left = days - 1;
      while (left > 0) { d = plus(d, 1); if (!(skip && weekend(d))) left--; }
      return d;
    }
    function workDays(a, b, skip) {
      var n = 0;
      for (var d = a; d <= b; d = plus(d, 1)) if (!(skip && weekend(d))) n++;
      return Math.max(1, n);
    }
    var WEEK = ["일", "월", "화", "수", "목", "금", "토"];
    function label(d) { return (d.getMonth() + 1) + "/" + d.getDate() + "(" + WEEK[d.getDay()] + ")"; }

    /* 저장 상태 */
    function blank() { return { start: "", skipWeekend: false, items: {} }; }
    var st = blank();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var parsed = JSON.parse(raw); if (parsed && typeof parsed === "object") st = Object.assign(blank(), parsed); }
    } catch (e) { /* 저장소를 쓸 수 없으면 이번 방문 동안만 유지 */ }
    if (!st.items || typeof st.items !== "object") st.items = {};

    var saveTimer = null;
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        try {
          localStorage.setItem(KEY, JSON.stringify(st));
          $saved.textContent = "이 브라우저에 자동 저장했습니다 · " + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
        } catch (e) {
          $saved.textContent = "이 브라우저에서는 자동 저장을 쓸 수 없어, 페이지를 닫으면 내용이 사라집니다.";
        }
      }, 250);
    }

    function item(row) {
      var id = row.getAttribute("data-id");
      if (!st.items[id]) st.items[id] = {};
      return st.items[id];
    }
    function isOn(row) {
      var it = st.items[row.getAttribute("data-id")] || {};
      return typeof it.on === "boolean" ? it.on : row.getAttribute("data-on") === "1";
    }
    function daysOf(row) {
      var it = st.items[row.getAttribute("data-id")] || {};
      var d = parseInt(it.days, 10);
      return d >= 1 && d <= 90 ? d : parseInt(row.getAttribute("data-days"), 10) || 1;
    }

    /* 계산 결과: [{row, on, days, start, end, memo}] */
    var plan = [];
    function compute() {
      var skip = !!st.skipWeekend;
      var cursor = parse(st.start);
      if (cursor) cursor = firstWork(cursor, skip);
      plan = rows.map(function (row) {
        var it = st.items[row.getAttribute("data-id")] || {};
        var p = { row: row, on: isOn(row), days: daysOf(row), start: null, end: null, memo: it.memo || "", manual: !!it.start,
                  vendor: it.vendor ? vendorById(it.vendor) : null };
        if (!p.on) return p;
        var s = parse(it.start) || cursor;
        if (s) {
          s = firstWork(s, skip);
          p.start = s;
          p.end = endOf(s, p.days, skip);
          cursor = firstWork(plus(p.end, 1), skip);
        }
        return p;
      });
    }

    function paint() {
      compute();
      $start.value = st.start || "";
      $skip.checked = !!st.skipWeekend;
      plan.forEach(function (p) {
        var r = p.row;
        r.classList.toggle("is-off", !p.on);
        r.querySelector(".s-on").checked = p.on;
        var days = r.querySelector(".s-days"), s = r.querySelector(".s-start"), e = r.querySelector(".s-end"), m = r.querySelector(".s-memo");
        days.disabled = s.disabled = e.disabled = !p.on;
        if (document.activeElement !== days) days.value = p.days;
        s.value = p.start ? fmt(p.start) : "";
        e.value = p.end ? fmt(p.end) : "";
        if (document.activeElement !== m) m.value = p.memo;
        r.querySelector(".s-auto").hidden = !(p.on && p.manual);
        paintVendor(r, p);
      });
      var used = plan.filter(function (p) { return p.on; });
      var dated = used.filter(function (p) { return p.start; });
      if (!dated.length) {
        $summary.innerHTML = "공사 시작일을 고르면 날짜가 채워집니다. · 선택한 공정 <strong>" + used.length + "</strong>개";
      } else {
        var first = dated.reduce(function (a, p) { return p.start < a ? p.start : a; }, dated[0].start);
        var last = dated.reduce(function (a, p) { return p.end > a ? p.end : a; }, dated[0].end);
        var span = Math.round((last - first) / 86400000) + 1;
        $summary.innerHTML = "<strong>" + label(first) + " ~ " + label(last) + "</strong> · 달력 기준 " + span + "일 · 공정 " + used.length + "개" +
          (st.skipWeekend ? " · 주말 제외" : "");
      }
      var nPicked = plan.filter(function (p) { return p.vendor; }).length;
      if (nPicked) $summary.innerHTML += " · 담은 업체 <strong>" + nPicked + "</strong>곳";
      paintPrint(used, dated);
    }

    /* 공정 칸 아래: 담은 업체 (없으면 업체 찾기 링크) */
    function paintVendor(r, p) {
      var slot = r.querySelector(".s-vendor");
      if (!slot) return;
      var v = p.vendor;
      var key = v ? v.id : "";
      if (slot.getAttribute("data-shown") === key && slot.childNodes.length) return;
      slot.setAttribute("data-shown", key);
      slot.classList.toggle("is-picked", !!v);
      slot.innerHTML = v
        ? '<span class="s-v-label">담은 업체</span><a class="s-v-name" href="' + SP.link("vendor/" + v.id + "/") + '">' + esc(v.name) + "</a>" +
          '<span class="s-v-phone">' + esc(window.SAMPLE_PHONE || "") + "</span>" +
          '<button type="button" class="s-unpick" aria-label="' + esc(v.name) + ' 일정에서 빼기">빼기</button>'
        : '<a class="s-find" href="' + esc(slot.getAttribute("data-find")) + '">＋ 업체 찾아 담기</a>';
    }

    function paintPrint(used, dated) {
      var head = '<h1>셀프 인테리어 공정 일정표</h1><p class="sp-sub">' + esc($summary.textContent) + "</p>";
      var trs = used.map(function (p, i) {
        var id = p.row.getAttribute("data-id");
        var info = window.PROCESS_INDEX[id] || {};
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(p.row.getAttribute("data-phase") || "") + "</td><td>" + esc(info.name || id) + "</td><td>" + esc(p.vendor ? p.vendor.name : "") + "</td><td>" + p.days + "일</td>" +
          "<td>" + (p.start ? fmt(p.start) : "") + "</td><td>" + (p.end ? fmt(p.end) : "") + "</td><td>" + esc(p.memo) + "</td></tr>";
      }).join("");
      $print.innerHTML = head +
        "<table><thead><tr><th>#</th><th>단계</th><th>공정</th><th>업체</th><th>기간</th><th>시작일</th><th>종료일</th><th>메모</th></tr></thead><tbody>" + trs + "</tbody></table>" +
        '<p class="sp-foot">' + esc(brandName) + " 공정 일정표 · 출력일 " + fmt(new Date()) +
        " · 기간은 예시 기본값이며 실제 일정은 업체와 확인하세요.</p>";
    }

    /* 입력 처리 */
    $start.addEventListener("change", function () { st.start = $start.value; save(); paint(); });
    $skip.addEventListener("change", function () { st.skipWeekend = $skip.checked; save(); paint(); });

    table.addEventListener("change", function (e) {
      var row = e.target.closest(".sched-row");
      if (!row) return;
      var it = item(row);
      var t = e.target;
      if (t.classList.contains("s-on")) it.on = t.checked;
      else if (t.classList.contains("s-days")) {
        var d = parseInt(t.value, 10);
        if (d >= 1 && d <= 90) it.days = d; else t.value = daysOf(row);
      } else if (t.classList.contains("s-start")) {
        if (t.value) it.start = t.value; else delete it.start;
      } else if (t.classList.contains("s-end")) {
        var p = plan[rows.indexOf(row)];
        var e2 = parse(t.value);
        if (p && p.start && e2 && e2 >= p.start) it.days = Math.min(90, workDays(p.start, e2, !!st.skipWeekend));
      } else if (t.classList.contains("s-memo")) it.memo = t.value.slice(0, 80);
      save(); paint();
    });
    table.addEventListener("input", function (e) {
      if (!e.target.classList.contains("s-memo")) return;
      item(e.target.closest(".sched-row")).memo = e.target.value.slice(0, 80);
      save();
      clearTimeout(table._pt); table._pt = setTimeout(function () { compute(); paintPrint(plan.filter(function (p) { return p.on; })); }, 300);
    });
    table.addEventListener("click", function (e) {
      if (e.target.classList.contains("s-unpick")) {
        delete item(e.target.closest(".sched-row")).vendor;
        save(); paint();
        return;
      }
      if (!e.target.classList.contains("s-auto")) return;
      delete item(e.target.closest(".sched-row")).start;
      save(); paint();
    });

    document.getElementById("sReset").addEventListener("click", function () {
      if (!window.confirm || window.confirm("입력한 시작일·날짜·메모와 담은 업체를 모두 지우고 처음 상태로 돌릴까요?")) {
        st = blank();
        try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
        $saved.textContent = "처음 상태로 되돌렸습니다.";
        paint();
      }
    });

    /* CSV — 엑셀에서 한글이 깨지지 않도록 UTF-8 BOM을 붙입니다 */
    function csvCell(v) {
      v = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(v)) v = "'" + v;            // 엑셀 수식으로 해석되지 않게
      return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }
    document.getElementById("sCsv").addEventListener("click", function () {
      compute();
      var lines = [["순서", "단계", "대분류", "공정", "업체", "연락처", "기간(작업일)", "시작일", "종료일", "메모"].join(",")];
      plan.filter(function (p) { return p.on; }).forEach(function (p, i) {
        var info = window.PROCESS_INDEX[p.row.getAttribute("data-id")] || {};
        lines.push([i + 1, p.row.getAttribute("data-phase"), info.categoryName, info.name,
          p.vendor ? p.vendor.name : "", p.vendor ? window.SAMPLE_PHONE : "", p.days, p.start ? fmt(p.start) : "", p.end ? fmt(p.end) : "", p.memo].map(csvCell).join(","));
      });
      var blob = new Blob(["﻿" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "selfpick-schedule" + (st.start ? "-" + st.start : "") + ".csv";   // 한글 파일명은 일부 브라우저에서 'download'로 바뀌어 영문 사용
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
    });

    document.getElementById("sPrintBtn").addEventListener("click", function () {
      paint();
      window.print();
    });
    window.addEventListener("beforeprint", paint);
    // 다른 탭(업체 상세)에서 업체를 담으면 바로 반영
    window.addEventListener("storage", function (e) {
      if (e.key !== KEY) return;
      var fresh = readSched();
      st.items = fresh.items; st.start = fresh.start; st.skipWeekend = fresh.skipWeekend;
      paint();
    });

    paint();
    // 가이드에서 #proc-<id>로 들어오면 그 공정을 강조
    if (/^#proc-[a-z0-9-]+$/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) { target.classList.add("is-focus"); setTimeout(function () { target.scrollIntoView({ block: "center" }); }, 60); }
    }
  }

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

  /* ---------------- 홈 슬라이드 ---------------- */
  function setupSlider() {
    var root = document.querySelector("[data-slider]");
    if (!root) return;
    var track = root.querySelector(".hs-track");
    var slides = root.querySelectorAll(".hs-slide");
    var dots = root.querySelectorAll(".hs-dot");
    var pauseBtn = root.querySelector(".hs-pause");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var current = 0, timer = null, userPaused = reduce, hover = false;

    function go(i) {
      current = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[current].offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth" });
      mark();
    }
    function mark() {
      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === current);
        if (i === current) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
    }
    function tick() { stop(); if (!userPaused && !hover) timer = setTimeout(function () { go(current + 1); tick(); }, 6000); }
    function stop() { clearTimeout(timer); timer = null; }
    function setPaused(p) {
      userPaused = p;
      pauseBtn.setAttribute("aria-pressed", p ? "true" : "false");
      pauseBtn.setAttribute("aria-label", p ? "자동 넘김 다시 시작" : "자동 넘김 멈추기");
      pauseBtn.textContent = p ? "▶" : "❚❚";
      tick();
    }

    root.querySelector(".hs-prev").addEventListener("click", function () { go(current - 1); tick(); });
    root.querySelector(".hs-next").addEventListener("click", function () { go(current + 1); tick(); });
    dots.forEach(function (d) { d.addEventListener("click", function () { go(+d.getAttribute("data-to")); tick(); }); });
    pauseBtn.addEventListener("click", function () { setPaused(!userPaused); });
    // 손가락으로 넘긴 위치를 점 표시에 반영
    var scrollT = null;
    track.addEventListener("scroll", function () {
      clearTimeout(scrollT);
      scrollT = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== current && slides[i]) { current = i; mark(); tick(); }
      }, 90);
    });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); tick(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); tick(); }
    });
    // 마우스를 올리거나 안쪽에 포커스가 있으면 잠시 멈춤
    root.addEventListener("mouseenter", function () { hover = true; stop(); });
    root.addEventListener("mouseleave", function () { hover = false; tick(); });
    root.addEventListener("focusin", function () { hover = true; stop(); });
    root.addEventListener("focusout", function () { hover = false; tick(); });
    root.addEventListener("touchstart", function () { stop(); }, { passive: true });
    if (reduce) setPaused(true); else tick();
  }

  /* ---------------- 업체 상세 갤러리 (크게 보기) ---------------- */
  function setupGallery() {
    var grid = document.querySelector("[data-gallery]");
    if (!grid) return;
    var shots = Array.prototype.slice.call(grid.querySelectorAll(".vd-shot"));
    var box = document.createElement("div");
    box.className = "lightbox";
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "시공 사진 크게 보기");
    box.innerHTML =
      '<button type="button" class="lb-btn lb-close" aria-label="닫기">✕</button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="이전 사진">‹</button>' +
      '<figure class="lb-figure"><img alt="" /><figcaption></figcaption></figure>' +
      '<button type="button" class="lb-btn lb-next" aria-label="다음 사진">›</button>';
    document.body.appendChild(box);
    var img = box.querySelector("img"), cap = box.querySelector("figcaption");
    var idx = 0, opener = null;

    function show(i) {
      idx = (i + shots.length) % shots.length;
      var src = shots[idx].querySelector("img");
      var c = shots[idx].querySelector(".vd-cap");
      img.src = src.src;
      img.alt = src.alt;
      cap.textContent = (c ? c.textContent + " · " : "") + (idx + 1) + " / " + shots.length;
    }
    function open(i) { opener = document.activeElement; show(i); box.hidden = false; document.body.style.overflow = "hidden"; box.querySelector(".lb-close").focus(); }
    function close() { box.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); }

    shots.forEach(function (b, i) { b.addEventListener("click", function () { open(i); }); });
    box.querySelector(".lb-close").addEventListener("click", close);
    box.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
    box.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "ArrowLeft") show(idx - 1);
    });
    // 밀어서 넘기기
    var sx = null;
    box.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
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

  setupSlider();
  setupGallery();

  window.addEventListener("resize", syncHeaderHeight);
  window.addEventListener("load", syncHeaderHeight);

  boot();
})();
