/* =========================================================
   셀프픽 — 화면 렌더러 (브라우저 · 빌드 스크립트 공용)
   ---------------------------------------------------------
   · DOM에 손대지 않는 순수 함수만 둡니다. 문자열(HTML)을 돌려줍니다.
   · 브라우저: app.js 가 window.SP 를 호출해 화면을 다시 그립니다.
   · 빌드:    scripts/build.mjs 가 같은 함수로 정적 HTML을 미리 만듭니다.
   · 주소 체계(정적 페이지)
       /                    홈
       /vendors/            업체 전체
       /category/<id>/      대분류
       /process/<id>/       세부 공정
       /guides/             가이드 목록
       /guide/<slug>/       가이드 본문
       /join/               입점 안내
   · 링크는 전부 link() 로 만듭니다. 페이지 깊이에 맞는 상대 경로(ROOT)를
     앞에 붙이므로 GitHub Pages 하위 경로(/selfpick/)에서도 그대로 동작합니다.
   ========================================================= */
(function (window) {
  "use strict";

  var ROOT = "";          // 현재 페이지에서 사이트 루트까지의 상대 경로 (예: "../../")

  /* ---------------- 유틸 ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function link(path) {
    return (ROOT + (path || "")) || "./";
  }

  /* 라우트 → 사이트 루트 기준 경로 ("" 는 홈) */
  function pathOf(route) {
    switch (route.name) {
      case "vendors": return "vendors/";
      case "category": return "category/" + route.id + "/";
      case "process": return "process/" + route.id + "/";
      case "guides": return "guides/";
      case "guide": return "guide/" + route.id + "/";
      case "join": return "join/";
      case "regions": return "regions/";
      case "region": return "region/" + route.id + "/";
      case "about": return "about/";
      case "contact": return "contact/";
      case "privacy": return "privacy/";
      case "terms": return "terms/";
      case "schedule": return "schedule/";
      case "vendor": return "vendor/" + route.id + "/";
      default: return "";
    }
  }

  /* 이미지 경로 → 주소 (미리보기 묶음 파일은 window.ASSET_URLS 로 바꿔 끼움) */
  function asset(path) {
    var m = window.ASSET_URLS;
    return m && m[path] ? m[path] : link(path);
  }

  function brand() { return (window.SITE && window.SITE.brand) || "셀프픽"; }

  function regionName(code) {
    var r = window.REGION_INDEX[code];
    return r ? r.name : "";
  }

  function procName(id) {
    var p = window.PROCESS_INDEX[id];
    return p ? p.name : "";
  }

  function findCategory(id) {
    return window.CATEGORIES.filter(function (c) { return c.id === id; })[0] || null;
  }

  function findVendor(id) {
    return window.VENDORS.filter(function (v) { return v.id === id; })[0] || null;
  }

  function findGuide(slug) {
    return window.GUIDES.filter(function (g) { return g.slug === slug; })[0] || null;
  }

  function catOf(processId) {
    var p = window.PROCESS_INDEX[processId];
    return p ? findCategory(p.categoryId) : null;
  }

  function guideForProcess(processId) {
    return window.GUIDES.filter(function (g) { return g.processId === processId; })[0] || null;
  }

  function guidesForCategory(catId) {
    return window.GUIDES.filter(function (g) { return g.categoryId === catId; });
  }

  function categoryVendorCount(catId) {
    return window.VENDORS.filter(function (v) {
      return v.processes.some(function (p) {
        var info = window.PROCESS_INDEX[p];
        return info && info.categoryId === catId;
      });
    }).length;
  }

  /* ---------------- 업체 필터 ---------------- */
  function currentScope(route) {
    if (route.name === "category") return { catId: route.id };
    if (route.name === "process") return { procId: route.id };
    return {};
  }

  function inScope(v, scope) {
    if (scope.procId) return v.processes.indexOf(scope.procId) !== -1;
    if (scope.catId) {
      return v.processes.some(function (p) {
        var info = window.PROCESS_INDEX[p];
        return info && info.categoryId === scope.catId;
      });
    }
    return true;
  }

  function inQuery(v, q) {
    if (!q) return true;
    var needle = q.toLowerCase().replace(/\s+/g, "");
    var hay = [
      v.name, v.area, v.tagline, regionName(v.region),
      v.processes.map(procName).join(" ")
    ].join(" ").toLowerCase().replace(/\s+/g, "");
    return hay.indexOf(needle) !== -1;
  }

  function filteredVendors(route, state) {
    var scope = currentScope(route);
    return window.VENDORS.filter(function (v) {
      if (state.region !== "all" && v.region !== state.region) return false;
      if (!inScope(v, scope)) return false;
      if (!inQuery(v, state.q)) return false;
      return true;
    });
  }

  function regionChipsHTML(route, state) {
    var scope = currentScope(route);
    return window.REGIONS.map(function (r) {
      var count = window.VENDORS.filter(function (v) {
        if (r.code !== "all" && v.region !== r.code) return false;
        return inScope(v, scope) && inQuery(v, state.q);
      }).length;
      return '<button type="button" class="chip' + (state.region === r.code ? " is-active" : "") +
        '" data-region="' + esc(r.code) + '">' + esc(r.name) +
        '<span class="chip-count">' + count + "</span></button>";
    }).join("");
  }

  /* ---------------- 공통 컴포넌트 ---------------- */
  var AD_META = {
    top: "728×90 (PC) · 320×100 (모바일)",
    listTop: "728×90 · 목록 상단",
    listMiddle: "336×280 · 목록 중간",
    guideBottom: "970×250 · 가이드 본문 하단",
    sidebar: "300×250 · 사이드"
  };

  /* 광고는 반드시 이 함수로 넣습니다 ('광고' 표시로 콘텐츠와 구분) */
  function adSlot(state, kind, note) {
    var ads = (window.SITE && window.SITE.adsense) || {};
    if (ads.enabled && ads.client && ads.slots && ads.slots[kind]) {
      // 실제 광고: '광고' 표시는 .ad-slot::before 가 붙입니다.
      return (
        '<div class="ad-slot is-live" data-ad-live="' + esc(kind) + '">' +
        '<ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(ads.client) +
        '" data-ad-slot="' + esc(ads.slots[kind]) + '" data-ad-format="auto" data-full-width-responsive="true"></ins>' +
        "</div>"
      );
    }
    if (!(window.SITE && window.SITE.showAdPlaceholders)) return "";
    return (
      '<div class="ad-slot" data-ad="' + kind + '"' + (state.ad ? "" : " hidden") + ">" +
      '<div class="ad-title">애드센스 광고 영역 · ' + esc(note || kind) + "</div>" +
      '<div class="ad-meta">' + esc(AD_META[kind] || "") + " · 승인 후 실제 광고가 게재됩니다</div>" +
      "</div>"
    );
  }

  var PIN_ICON = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a4.8 4.8 0 0 0-4.8 4.8c0 3.6 4.8 8.2 4.8 8.2s4.8-4.6 4.8-8.2A4.8 4.8 0 0 0 8 1.5zm0 6.6a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="currentColor"/></svg>';
  var PHONE_ICON = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.3 1.8l2 2.3c.4.5.4 1.1 0 1.6l-.9 1c.7 1.4 1.8 2.6 3.2 3.3l1-.9c.5-.4 1.1-.4 1.6 0l2.2 2c.4.4.4 1.1 0 1.5l-1 1c-.8.8-2 1-3 .5C6.4 12.6 3.4 9.6 2 6.6c-.5-1-.3-2.2.5-3l1-1c.3-.4.5-.5.8-.8z" fill="currentColor"/></svg>';

  /* 업체 사진 (없으면 '이미지 준비 중' 자리) — 카드·상세 공용 */
  function vendorMedia(v, cat, lazy) {
    return v.image
      ? '<img class="vendor-photo" src="' + asset(v.image) + '" alt="' + esc(v.imageAlt || v.name + " 대표 이미지") + '"' +
          (lazy ? ' loading="lazy"' : "") + ' width="480" height="300" />' +
        '<span class="media-badge">샘플 그림</span>'
      : '<div class="vendor-thumb">' + (cat ? cat.icon : "🏠") + " 이미지 준비 중</div>";
  }

  function vendorBadges(v, max) {
    var list = max ? v.processes.slice(0, max) : v.processes;
    return '<span class="badge-region">' + PIN_ICON + esc(v.area || regionName(v.region)) + "</span>" +
      list.map(function (p) { return '<span class="badge-proc">' + esc(procName(p)) + "</span>"; }).join("") +
      (v.processes.length > list.length ? '<span class="badge-proc is-more">+' + (v.processes.length - list.length) + "</span>" : "");
  }

  function vendorStatusTag(v) {
    return v.status === "pending"
      ? '<span class="vendor-status is-pending">입점 대기</span>'
      : '<span class="vendor-status">[샘플]</span>';
  }

  function vendorCard(v) {
    var cat = catOf(v.processes[0]);
    var statusTag = vendorStatusTag(v);
    // 지역 · 세부 공정 배지를 카드에서 가장 먼저 보이게
    var badges = vendorBadges(v, 2);

    var href = link("vendor/" + v.id + "/");

    return (
      '<article class="vendor-card" data-vendor="' + esc(v.id) + '">' +
        '<a class="vendor-media" href="' + href + '" tabindex="-1" aria-hidden="true">' + vendorMedia(v, cat, true) + "</a>" +
        '<div class="vendor-body">' +
          '<div class="vendor-badges">' + badges + "</div>" +
          '<div class="vendor-top">' +
            '<h3 class="vendor-name"><a href="' + href + '">' + esc(v.name) + "</a></h3>" + statusTag +
          "</div>" +
          '<p class="vendor-tagline">' + esc(v.tagline) + "</p>" +
          '<div class="vendor-foot">' +
            '<span class="phone">' + PHONE_ICON + esc(window.SAMPLE_PHONE) + "</span>" +
            '<a class="vendor-cta" href="' + href + '">자세히 보기</a>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function premiumCard(v) {
    return (
      '<div class="premium-card" data-vendor="' + esc(v.id) + '">' +
        '<span class="premium-badge">프리미엄</span>' +
        '<div class="premium-body">' +
          '<strong><a class="premium-link" href="' + link("vendor/" + v.id + "/") + '">' + esc(v.name) + "</a>" +
            " <small style=\"font-weight:600;opacity:.7\">[샘플]</small></strong>" +
          "<span>" + esc(v.tagline) + "</span>" +
          '<div class="premium-tags">' + v.processes.map(function (p) {
            return "<i>" + esc(procName(p)) + "</i>";
          }).join("") + "<i>" + esc(v.area) + "</i></div>" +
        "</div>" +
        '<a class="premium-cta" href="' + link("join/") + '#apply">배너 자리 입점 문의</a>' +
      "</div>"
    );
  }

  function vendorListHTML(list, opts) {
    opts = opts || {};
    if (!list.length) {
      return (
        '<div class="empty-state">' +
          '<strong>조건에 맞는 업체가 아직 없습니다</strong>' +
          "<p>이 지역·공정은 아직 입점 업체가 없습니다. 입점 문의를 남겨 주시면 순차적으로 안내드립니다.</p>" +
          '<a class="mini-btn" href="' + link("join/") + '#apply">입점 신청하기</a>' +
        "</div>"
      );
    }

    var premium = list.filter(function (v) { return v.premium; });
    var normal = list.filter(function (v) { return !v.premium; });
    var limit = opts.limit || normal.length;
    var shown = normal.slice(0, limit);

    var html = "";
    if (premium.length && opts.showPremium !== false) {
      html += '<div class="premium-list">' + premium.slice(0, 2).map(premiumCard).join("") + "</div>";
    }
    html += '<div class="vendor-grid">' + shown.map(vendorCard).join("") + "</div>";
    if (normal.length > shown.length) {
      html += '<div style="margin-top:16px;text-align:center">' +
        '<a class="ghost-btn" href="' + link("vendors/") + '">업체 ' +
        (normal.length - shown.length) + "개 더 보기</a></div>";
    }
    return html;
  }

  /* 읽는 시간: 값이 없으면 본문 글자 수로 계산 (분당 약 500자) */
  function readMinutes(g) {
    if (g.readMinutes) return g.readMinutes;
    var text = [].concat(g.intro || [], (g.sections || []).map(function (s) {
      return (s.paragraphs || []).join("") + (s.list || []).join("");
    }), g.checklist || [], g.cautions || [], (g.faq || []).map(function (f) { return f.q + f.a; })).join("");
    return Math.max(3, Math.round(text.replace(/\s+/g, "").length / 500));
  }

  function guideCard(g) {
    var cat = findCategory(g.categoryId);
    return (
      '<a class="guide-card" href="' + link("guide/" + g.slug + "/") + '">' +
        '<span class="g-emoji">' + esc(g.thumbnailEmoji || "📘") + "</span>" +
        "<h3>" + esc(g.title) + "</h3>" +
        "<p>" + esc(g.summary) + "</p>" +
        '<div class="g-meta">' + esc(cat ? cat.name : "") + " · " + esc(procName(g.processId)) +
          " · 읽는 시간 " + esc(readMinutes(g)) + "분</div>" +
      "</a>"
    );
  }

  function crumbs(items) {
    return '<nav class="crumbs" aria-label="위치">' +
      items.map(function (it, i) {
        var sep = i ? "<span>›</span>" : "";
        return sep + (it.path != null ? '<a href="' + esc(link(it.path)) + '">' + esc(it.label) + "</a>" : esc(it.label));
      }).join("") + "</nav>";
  }

  function notFound(title, body, path, label) {
    return (
      '<div class="wrap"><div class="empty-state"><strong>' + esc(title) + "</strong>" +
      "<p>" + esc(body) + "</p>" +
      '<a class="mini-btn" href="' + link(path) + '">' + esc(label) + "</a></div></div>"
    );
  }

  /* ---------------- 지역 공통 ---------------- */
  function realRegions() {
    return window.REGIONS.filter(function (r) { return r.code !== "all"; });
  }

  function regionVendorCount(code) {
    return window.VENDORS.filter(function (v) { return v.region === code; }).length;
  }

  function regionCards(currentCode) {
    return '<div class="region-grid">' + realRegions().map(function (r) {
      var n = regionVendorCount(r.code);
      return '<a class="region-card' + (r.code === currentCode ? " is-active" : "") + '" href="' + link("region/" + r.code + "/") + '"' +
        (r.code === currentCode ? ' aria-current="page"' : "") + ">" +
        "<strong>" + esc(r.name) + "</strong>" +
        "<span>" + esc(r.full || r.name) + " · 업체 " + n + "곳</span></a>";
    }).join("") + "</div>";
  }

  /* ---------------- 화면: 지역 목록 ---------------- */
  function renderRegions() {
    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "지역별 업체" }]) +
        '<div class="page-head"><h1>지역별 인테리어 업체</h1>' +
          "<p>전국 17개 시·도별로 공정 업체와 공사 전 확인할 점을 정리했습니다. 지역을 고르면 그 지역의 공정별 업체 수와 목록을 볼 수 있습니다.</p></div>" +
        regionCards("") +
        '<div class="notice-box" style="margin-top:22px"><strong>업체 정보 안내</strong>' +
          "현재 게시된 업체는 모두 시안용 샘플입니다. 실제 업체는 사전 동의를 받은 뒤에만 게시합니다. " +
          '<a href="' + link("join/") + '">입점 안내 보기 ›</a></div>' +
      "</div>"
    );
  }

  /* ---------------- 화면: 지역 상세 ---------------- */
  function renderRegion(code, state) {
    var r = window.REGION_INDEX[code];
    if (!r || code === "all") return notFound("페이지를 찾을 수 없습니다", "주소가 올바른지 확인해 주세요.", "regions/", "지역 목록으로");

    var regionState = { region: code, q: "", ad: state.ad };
    var list = filteredVendors({ name: "region" }, regionState);
    var premiumCount = list.filter(function (x) { return x.premium; }).length;

    // 공정별 업체 수 (대분류별 묶음)
    var procBlocks = window.CATEGORIES.map(function (c) {
      var tags = c.processes.map(function (p) {
        var n = list.filter(function (x) { return x.processes.indexOf(p.id) !== -1; }).length;
        return '<a class="proc-tag' + (n ? "" : " is-empty") + '" href="' + link("process/" + p.id + "/") + "?region=" + esc(code) + '">' +
          esc(p.name) + '<span class="cnt">' + n + "</span></a>";
      }).join("");
      return '<div class="region-proc"><h3>' + c.icon + " " + esc(c.name) + '</h3><div class="proc-tags">' + tags + "</div></div>";
    }).join("");

    var tips = (r.tips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
      "<li>업체마다 출장 범위가 다르므로, 시·군·구 단위로 시공 가능한지 먼저 확인하세요.</li>";

    // 대분류마다 가이드 1편
    var guides = window.CATEGORIES.map(function (c) { return guidesForCategory(c.id)[0]; }).filter(Boolean);

    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "지역별 업체", path: "regions/" }, { label: r.name }]) +
        '<div class="page-head"><h1>' + esc(r.name) + " 인테리어 업체 찾기</h1>" +
          "<p>" + esc(r.full || r.name) + "의 공정별 인테리어 업체와 공사 전 확인할 점을 모았습니다. 공정을 누르면 " + esc(r.name) + " 업체만 걸러서 볼 수 있습니다.</p></div>" +

        '<section class="section">' +
          '<div class="section-head"><h2>' + esc(r.name) + " 공정별 업체</h2><p>숫자는 게시된 업체 수 (샘플)</p></div>" +
          '<div class="region-procs">' + procBlocks + "</div>" +
        "</section>" +

        adSlot(state, "listTop", "목록 상단") +

        '<section class="section">' +
          '<div class="section-head"><h2>' + esc(r.name) + " 업체 목록</h2></div>" +
          '<p class="count-line">총 <strong>' + list.length + "</strong>개 업체" +
            (premiumCount ? " (프리미엄 " + premiumCount + " 포함)" : "") + " · 샘플 데이터</p>" +
          vendorListHTML(list) +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>' + esc(r.name) + " 공사 전 확인할 점</h2></div>" +
          '<ul class="check-list region-tips">' + tips + "</ul>" +
        "</section>" +

        adSlot(state, "listMiddle", "목록 중간") +

        '<section class="section">' +
          '<div class="section-head"><h2>견적 전에 읽어 볼 공정 가이드</h2><a class="more" href="' + link("guides/") + '">전체 보기 ›</a></div>' +
          '<div class="guide-grid">' + guides.map(guideCard).join("") + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>다른 지역</h2></div>' +
          regionCards(code) +
        "</section>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 홈 ---------------- */
  /* 공정 고르기 블록 — 홈에서는 빼고 업체 찾기(vendors/) 화면에서 씁니다 */
  function processPickerHTML() {
    var catCards = window.CATEGORIES.map(function (c, i) {
      return (
        '<a class="cat-card" href="' + link("category/" + c.id + "/") + '">' +
          '<span class="cat-top"><span class="cat-icon">' + c.icon + "</span>" +
            '<span class="cat-no">' + (i < 9 ? "0" : "") + (i + 1) + "</span></span>" +
          "<h3>" + esc(c.name) + "</h3>" +
          "<p>" + esc(c.summary) + "</p>" +
          '<span class="cat-meta">세부 공정 ' + c.processes.length + "개 · 업체 " + categoryVendorCount(c.id) + '곳<span class="cat-go" aria-hidden="true">›</span></span>' +
        "</a>"
      );
    }).join("");

    return (
      '<section class="section">' +
        '<div class="section-head"><h2>공정 대분류</h2><p>6개 분류 · 25개 세부 공정</p></div>' +
        '<div class="cat-grid">' + catCards + "</div>" +
      "</section>" +
      '<section class="section">' +
        '<div class="section-head"><h2>세부 공정으로 바로 찾기</h2><p>공정 하나를 전문으로 하는 업체를 찾을 때</p></div>' +
        procGroupsHTML(function (p) { return "process/" + p.id + "/"; }) +
      "</section>"
    );
  }

  /* 대분류별 세부 공정 묶음. hrefOf(p) 가 null 이면 그 공정은 글자만 표시 */
  function procGroupsHTML(hrefOf) {
    return '<div class="proc-groups">' + window.CATEGORIES.map(function (c) {
      return (
        '<div class="proc-group">' +
          '<a class="proc-group-name" href="' + link("category/" + c.id + "/") + '"><span aria-hidden="true">' + c.icon + "</span>" + esc(c.name) + "</a>" +
          '<div class="proc-tags">' +
            c.processes.map(function (p) {
              var h = hrefOf(p);
              return h ? '<a class="proc-tag" href="' + link(h) + '">' + esc(p.name) + "</a>"
                       : '<span class="proc-tag is-empty">' + esc(p.name) + "</span>";
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("") + "</div>";
  }

  /* ---------------- 화면: 홈 ----------------
     손님이 가장 먼저 하는 일은 "우리 지역"을 고르는 것 → 지역 17곳을 첫 화면에 크게.
     공정 대분류·세부 공정 고르기와 업체 목록은 업체 찾기(vendors/)·공정 가이드(guides/) 화면에 있습니다. */
  /* 홈 슬라이드 — 볼거리(일정표·가이드·업체 찾기·입점)를 넘겨 보며 고르게 */
  function homeSlides() {
    var G = window.SAMPLE_GALLERY ? window.SAMPLE_GALLERY.dir : "images/samples/";
    var slides = [{
      kicker: "공정 일정표",
      title: "시작일만 고르면 공사 순서가 한눈에",
      body: "철거부터 입주청소까지 " + Object.keys(window.PROCESS_INDEX).length + "개 공정의 날짜를 자동으로 잡아 드려요. 기간·메모는 직접 고치고, 인쇄해서 현장에 붙여 두세요.",
      cta: "내 공사 일정 만들기", path: "schedule/", img: G + "turnkey-4.svg"
    }];
    [["bathroom", "욕실 리모델링 가이드"], ["kitchen", "주방 가이드"]].forEach(function (x) {
      var g = guideForProcess(x[0]);
      if (g) slides.push({ kicker: x[1], title: g.title, body: g.summary, cta: "가이드 읽기", path: "guide/" + g.slug + "/", img: G + x[0] + "-4.svg" });
    });
    slides.push({
      kicker: "업체 찾기",
      title: "공정별로 우리 동네 시공팀 찾기",
      body: "철거·목공·도배·타일·욕실까지 " + Object.keys(window.PROCESS_INDEX).length + "개 세부 공정으로 나눠 업체를 모았어요. 지역과 검색어로 걸러 보세요.",
      cta: "업체 찾기", path: "vendors/", img: G + "wallpaper-4.svg"
    });
    slides.push({
      kicker: "업체 사장님께",
      title: "등록비·수수료 없이 우리 업체 소개",
      body: "사전 동의를 받은 업체만 게시합니다. 신청서를 남겨 주시면 게시 동의서를 안내해 드려요.",
      cta: "입점 안내 보기", path: "join/", img: G + "carpentry-4.svg"
    });
    return slides;
  }

  function homeSliderHTML() {
    var slides = homeSlides();
    var n = slides.length;
    return (
      '<section class="home-slider" aria-roledescription="carousel" aria-label="추천 콘텐츠" data-slider>' +
        '<div class="hs-track" tabindex="0" aria-live="off">' +
          slides.map(function (x, i) {
            return '<article class="hs-slide" id="hs-' + (i + 1) + '" aria-roledescription="slide" aria-label="' + (i + 1) + " / " + n + '">' +
              '<div class="hs-text">' +
                '<span class="hs-kicker">' + esc(x.kicker) + "</span>" +
                "<h2>" + esc(x.title) + "</h2>" +
                "<p>" + esc(x.body) + "</p>" +
                '<a class="hs-cta" href="' + link(x.path) + '">' + esc(x.cta) + " ›</a>" +
              "</div>" +
              '<div class="hs-media"><img src="' + asset(x.img) + '" alt="" width="480" height="300"' + (i ? ' loading="lazy"' : "") + ' />' +
                '<span class="media-badge">샘플 그림</span></div>' +
            "</article>";
          }).join("") +
        "</div>" +
        '<div class="hs-controls">' +
          '<button type="button" class="hs-btn hs-prev" aria-label="이전 슬라이드">‹</button>' +
          '<div class="hs-dots">' + slides.map(function (x, i) {
            return '<button type="button" class="hs-dot' + (i ? "" : " is-active") + '" data-to="' + i + '" aria-label="' + (i + 1) + "번째: " + esc(x.kicker) + '"' + (i ? "" : ' aria-current="true"') + "></button>";
          }).join("") + "</div>" +
          '<button type="button" class="hs-btn hs-next" aria-label="다음 슬라이드">›</button>' +
          '<button type="button" class="hs-btn hs-pause" aria-pressed="false" aria-label="자동 넘김 멈추기">❚❚</button>' +
        "</div>" +
      "</section>"
    );
  }

  /* 홈: 처음 하는 분을 위한 공사 순서 (SCHEDULE_ORDER 단계 그대로) */
  function homeStepsHTML() {
    var phases = window.SCHEDULE_ORDER || [];
    if (!phases.length) return "";
    var cards = phases.map(function (ph, i) {
      var chips = ph.steps.filter(function (st) { return st.id !== "turnkey"; }).map(function (st) {
        var g = guideForProcess(st.id);
        var path = g ? "guide/" + g.slug + "/" : "process/" + st.id + "/";
        return '<a class="hstep-chip" href="' + link(path) + '">' + esc(procName(st.id)) + "</a>";
      }).join("");
      return '<li class="hstep">' +
        '<div class="hstep-top"><span class="hstep-no">' + (i + 1) + '</span><h3>' + esc(ph.phase) + "</h3></div>" +
        (ph.tip ? "<p>" + esc(ph.tip) + "</p>" : "") +
        '<div class="hstep-chips">' + chips + "</div>" +
      "</li>";
    }).join("");
    return (
      '<section class="section home-steps" aria-labelledby="homeStepsTitle">' +
        '<div class="hsteps-head">' +
          '<span class="eyebrow">처음 하는 셀프 인테리어</span>' +
          '<h2 id="homeStepsTitle">셀프 인테리어는 처음이시죠?</h2>' +
          '<p>공사는 <strong>뜯고 → 속을 채우고 → 뼈대를 세우고 → 마감하고 → 설치하는</strong> 순서로 진행해요. ' +
            "이 순서만 지켜도 다 해 놓은 곳을 다시 뜯는 일을 줄일 수 있어요. 공정 이름을 누르면 견적 기준과 체크리스트를 볼 수 있어요.</p>" +
        "</div>" +
        '<ol class="hsteps">' + cards +
          '<li class="hstep hstep-cta">' +
            "<h3>순서대로 날짜까지 잡아 보세요</h3>" +
            "<p>시작일만 고르면 이 순서대로 공정별 날짜를 계산해 드려요.</p>" +
            '<a class="hs-cta" href="' + link("schedule/") + '">공정 일정표 만들기 ›</a>' +
          "</li>" +
        "</ol>" +
      "</section>"
    );
  }

  function renderHome(state) {
    var regionsBig = realRegions().map(function (r) {
      var n = regionVendorCount(r.code);
      return '<a class="hr-card" href="' + link("region/" + r.code + "/") + '">' +
        "<strong>" + esc(r.name) + "</strong>" +
        "<span>" + esc(r.full || r.name) + "</span>" +
        '<em>업체 ' + n + "곳</em></a>";
    }).join("");

    return (
      '<div class="wrap">' +

        // 첫 인사 — 광고 문구가 아니라 공감하는 인사. 업체를 보증하는 표현(믿을 수 있는·검증된 등)은 쓰지 않습니다.
        '<section class="home-greet" aria-label="인사말">' +
          '<p class="greet-hello">어서 오세요, ' + esc(brand()) + "입니다</p>" +
          '<p class="greet-title">처음 꾸미는 내 집, 설레면서도 막막하셨죠?</p>' +
          '<p class="greet-body">벽지 색 하나, 타일 한 장까지 내 손으로 골라 예쁘게 꾸미고 싶은 그 마음, 저희도 잘 알아요. ' +
            "우리 동네 시공팀 찾기부터 공정별 체크리스트와 공사 일정까지, 우리 집이 조금씩 예뻐지는 모든 과정을 " +
            esc(brand()) + "이 곁에서 차근차근 함께할게요.</p>" +
        "</section>" +

        '<section class="home-region" aria-labelledby="homeRegionTitle">' +
          '<div class="hr-head">' +
            '<span class="eyebrow">전국 17개 시·도</span>' +
            '<h1 id="homeRegionTitle">어느 지역에서 <em>공사하세요?</em></h1>' +
            '<p class="lead">지역을 고르면 그 지역에서 활동하는 인테리어 업체를 공정별로 보여 드리고, 공사 전에 확인할 점도 함께 안내합니다.</p>' +
          "</div>" +
          '<div class="hr-grid">' + regionsBig + "</div>" +
          '<form class="hero-search hr-search" id="heroSearch" action="' + link("vendors/") + '" method="get" role="search">' +
            '<input type="search" id="heroInput" name="q" placeholder="공정·업체명으로 찾기 (예: 욕실, 도배)" value="' + esc(state.q) + '" autocomplete="off" aria-label="업체 검색" />' +
            '<button type="submit">검색</button>' +
          "</form>" +
        "</section>" +

        '<ul class="trust-strip">' +
          '<li><span class="trust-ic" aria-hidden="true">✓</span><div><strong>사전 동의 업체만</strong><span>동의 없이 업체 정보를 올리지 않습니다</span></div></li>' +
          '<li><span class="trust-ic" aria-hidden="true">₩</span><div><strong>등록비·수수료 0원</strong><span>업체에게 게시 비용을 받지 않습니다</span></div></li>' +
          '<li><span class="trust-ic" aria-hidden="true">≡</span><div><strong>공정 가이드 ' + window.GUIDES.length + '편</strong><span>견적 기준·체크리스트·FAQ 정리</span></div></li>' +
        "</ul>" +

        homeSliderHTML() +

        homeStepsHTML() +

        adSlot(state, "top", "홈 상단") +

        '<section class="section">' +
          '<div class="section-head"><h2>공사 전에 읽어 보세요</h2><a class="more" href="' + link("guides/") + '">공정 가이드 전체 ›</a></div>' +
          '<div class="guide-grid">' + window.GUIDES.slice(0, 3).map(guideCard).join("") + "</div>" +
        "</section>" +

        scheduleLinkBox("") +

        '<section class="section">' +
          '<div class="cta-band">' +
            '<div class="cta-text">' +
              '<span class="eyebrow">업체 사장님께</span>' +
              "<h2>우리 업체도 무료로 소개해 보세요</h2>" +
              "<p>" + esc(brand()) + "은 사전 동의를 받은 업체만 게시합니다. 등록비·수수료 없이 소개해 드리고, 언제든 수정·삭제를 요청할 수 있습니다.</p>" +
            "</div>" +
            '<div class="cta-actions">' +
              '<a class="cta-primary" href="' + link("join/#apply") + '">입점 신청하기</a>' +
              '<a class="cta-ghost" href="' + link("join/") + '">입점 안내 보기</a>' +
            "</div>" +
          "</div>" +
        "</section>" +

      "</div>"
    );
  }

  /* ---------------- 화면: 목록(전체/대분류/세부공정) ---------------- */
  function renderList(route, state) {
    var cat = null;
    var proc = null;

    if (route.name === "category") cat = findCategory(route.id);
    if (route.name === "process") {
      proc = window.PROCESS_INDEX[route.id] || null;
      if (proc) cat = findCategory(proc.categoryId);
    }

    if ((route.name === "category" && !cat) || (route.name === "process" && !proc)) {
      return notFound("페이지를 찾을 수 없습니다", "주소가 올바른지 확인해 주세요.", "", "홈으로");
    }

    var list = filteredVendors(route, state);
    var premiumCount = list.filter(function (v) { return v.premium; }).length;
    var countLabel = "총 <strong>" + list.length + "</strong>개 업체" +
      (premiumCount ? " (프리미엄 " + premiumCount + " 포함)" : "") + " · 샘플 데이터" +
      (state.region !== "all" ? " · " + esc(regionName(state.region)) : "") +
      (state.q ? ' · 검색 "' + esc(state.q) + '"' : "");

    var head, crumbItems, procChips;
    if (route.name === "vendors") {
      crumbItems = [{ label: "홈", path: "" }, { label: "업체 찾기" }];
      head = '<div class="page-head"><h1>업체 찾기</h1>' +
        "<p>공정 대분류나 세부 공정을 고르거나, 위의 지역·검색어로 업체 목록을 걸러 보세요. 모든 업체는 시안용 샘플입니다.</p></div>" +
        // 검색·지역 필터가 걸려 있으면 목록을 먼저 보여 주고, 없을 때만 공정 고르기를 위에 둡니다
        (state.q || state.region !== "all" ? "" : processPickerHTML()) +
        '<div class="section-head" style="margin-top:8px"><h2>업체 목록</h2></div>';
    } else if (proc) {
      crumbItems = [
        { label: "홈", path: "" },
        { label: "업체 찾기", path: "vendors/" },
        { label: cat.name, path: "category/" + cat.id + "/" },
        { label: proc.name }
      ];
      head = '<div class="page-head"><h1>' + esc(proc.name) + " 업체</h1>" +
        "<p>" + esc(proc.summary) + "</p></div>";
    } else {
      crumbItems = [{ label: "홈", path: "" }, { label: "업체 찾기", path: "vendors/" }, { label: cat.name }];
      head = '<div class="page-head"><h1>' + esc(cat.name) + " 업체</h1>" +
        "<p>" + esc(cat.summary) + "</p></div>";
    }

    // 세부 공정 칩 (대분류·세부공정 화면에서 모두 노출)
    if (cat) {
      procChips = '<div class="proc-tags" style="margin:0 0 18px">' +
        '<a class="proc-tag' + (proc ? "" : " is-active") + '" href="' + link("category/" + cat.id + "/") + '">전체</a>' +
        cat.processes.map(function (p) {
          return '<a class="proc-tag' + (proc && proc.id === p.id ? " is-active" : "") +
            '" href="' + link("process/" + p.id + "/") + '">' + esc(p.name) + "</a>";
        }).join("") + "</div>";
    } else {
      procChips = "";
    }

    // 관련 가이드 (세부 공정 화면에서는 해당 공정 가이드를 먼저)
    var relatedGuides = cat ? guidesForCategory(cat.id) : window.GUIDES.slice(0, 3);
    var ownGuide = proc ? guideForProcess(proc.id) : null;
    if (ownGuide) {
      relatedGuides = [ownGuide].concat(relatedGuides.filter(function (g) { return g.slug !== ownGuide.slug; }));
    }
    var guideHeading = proc ? (ownGuide ? "이 공정 가이드" : "관련 공정 가이드") : "관련 공정 가이드";
    var guideBlock = "";
    if (relatedGuides.length) {
      guideBlock = '<section class="section">' +
        '<div class="section-head"><h2>' + guideHeading + "</h2>" +
        '<a class="more" href="' + link("guides/") + '">전체 보기 ›</a></div>' +
        '<div class="guide-grid">' + relatedGuides.map(guideCard).join("") + "</div></section>";
    }

    var directGuide = "";
    if (ownGuide) {
      directGuide = '<div class="notice-box" style="margin-bottom:22px">' +
        "<strong>" + esc(proc.name) + " 견적 기준이 궁금하다면</strong>" +
        "범위·비용·확인 항목을 정리한 가이드를 먼저 읽어 보세요. " +
        '<a href="' + link("guide/" + ownGuide.slug + "/") + '">' + esc(ownGuide.title) + " ›</a></div>";
    }

    return (
      '<div class="wrap">' +
        crumbs(crumbItems) + head + directGuide + procChips +
        adSlot(state, "listTop", "목록 상단") +
        '<p class="count-line">' + countLabel + "</p>" +
        vendorListHTML(list) +
        adSlot(state, "listMiddle", "목록 중간") +
        guideBlock +
      "</div>"
    );
  }

  /* ---------------- 화면: 가이드 목록 ---------------- */
  function renderGuides(state) {
    var cards = window.GUIDES.slice().sort(function (a, b) {
      var ai = window.CATEGORIES.findIndex(function (c) { return c.id === a.categoryId; });
      var bi = window.CATEGORIES.findIndex(function (c) { return c.id === b.categoryId; });
      return ai - bi;
    }).map(guideCard).join("");

    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "공정 가이드" }]) +
        '<div class="page-head"><h1>공정 가이드</h1>' +
        "<p>공정별 범위·비용 기준·현장 확인 항목을 정리했습니다. 견적을 받기 전에 읽어 두면 비교가 쉬워집니다.</p></div>" +
        adSlot(state, "top", "가이드 목록 상단") +
        scheduleLinkBox("") +
        '<section class="section">' +
          '<div class="section-head"><h2>공정 골라 가이드 보기</h2><p>분류 이름을 누르면 그 분류의 업체 목록으로 갑니다</p></div>' +
          procGroupsHTML(function (p) { var g = guideForProcess(p.id); return g ? "guide/" + g.slug + "/" : null; }) +
        "</section>" +
        '<section class="section">' +
          '<div class="section-head"><h2>전체 가이드</h2><p>' + window.GUIDES.length + "편</p></div>" +
          '<div class="guide-grid">' + cards + "</div>" +
        "</section>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 가이드 상세 ---------------- */
  function renderGuide(slug, state) {
    var g = findGuide(slug);
    if (!g) {
      return notFound("글을 찾을 수 없습니다", "주소가 바뀌었거나 삭제된 글입니다.", "guides/", "가이드 목록으로");
    }

    var cat = findCategory(g.categoryId);
    var proc = window.PROCESS_INDEX[g.processId];

    var intro = g.intro.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");

    var sections = g.sections.map(function (s) {
      var body = "";
      if (s.paragraphs) body += s.paragraphs.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      if (s.list) body += "<ul>" + s.list.map(function (li) { return "<li>" + esc(li) + "</li>"; }).join("") + "</ul>";
      return '<h2 id="' + esc(s.id) + '">' + esc(s.heading) + "</h2>" + body;
    }).join("");

    var costRows = (g.costs || []).map(function (c) {
      return '<tr><td data-label="항목">' + esc(c.item) + '</td><td data-label="개략 금액" class="price">' + esc(c.range) +
        '</td><td data-label="비고">' + esc(c.note) + "</td></tr>";
    }).join("");

    var costTable = costRows
      ? '<h2 id="cost">비용 기준 (개략)</h2>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>항목</th><th>개략 금액</th><th>비고</th></tr></thead>' +
        "<tbody>" + costRows + "</tbody></table></div>" +
        '<p class="cost-note">' + esc(window.COST_NOTE) + "</p>"
      : "";

    // 금액 범위 대신 견적 구성 항목을 정리한 글 (근거 있는 금액이 확보되기 전까지)
    var factorRows = (g.costFactors || []).map(function (c) {
      return '<tr><td data-label="견적 항목">' + esc(c.item) + '</td><td data-label="견적 단위" class="price">' + esc(c.unit) +
        '</td><td data-label="변동 요인">' + esc(c.note) + "</td></tr>";
    }).join("");
    if (!costRows && factorRows) {
      costTable = '<h2 id="cost">견적 구성과 비용 요인</h2>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>견적 항목</th><th>견적 단위</th><th>금액을 바꾸는 요인</th></tr></thead>' +
        "<tbody>" + factorRows + "</tbody></table></div>" +
        '<p class="cost-note">' + esc(window.COST_FACTOR_NOTE || "") + "</p>";
    }

    var checklist = (g.checklist || []).length
      ? '<h2 id="checklist">계약 전 체크리스트</h2><ul class="check-list">' +
        g.checklist.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>"
      : "";

    var cautions = (g.cautions || []).length
      ? '<h2 id="caution">주의할 점</h2><ul class="caution-list">' +
        g.cautions.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>"
      : "";

    var faq = (g.faq || []).length
      ? '<h2 id="faq">자주 묻는 질문</h2><dl class="faq">' +
        g.faq.map(function (f) { return "<dt>Q. " + esc(f.q) + "</dt><dd>" + esc(f.a) + "</dd>"; }).join("") +
        "</dl>"
      : "";

    // 이 공정 업체 (글 하단 배너 연결)
    var related = window.VENDORS.filter(function (v) { return v.processes.indexOf(g.processId) !== -1; });
    var relatedHTML = related.length
      ? '<div class="related-vendors">' +
          "<h2>" + esc(proc ? proc.name : "관련") + " 업체</h2>" +
          '<p class="sub">이 공정을 전문으로 하는 업체입니다. 모두 시안용 샘플이며, 입점 문의로 연결됩니다.</p>' +
          '<div class="vendor-grid">' + related.slice(0, 3).map(vendorCard).join("") + "</div>" +
          '<div style="margin-top:14px"><a class="ghost-btn" href="' + link("process/" + g.processId + "/") + '">' +
            esc(proc ? proc.name : "전체") + " 업체 전체 보기 ›</a></div>" +
        "</div>"
      : "";

    // 목차 (본문 섹션 + 비용·체크리스트·주의·FAQ)
    var tocItems = g.sections.map(function (s) { return { id: s.id, label: s.heading }; });
    if (costTable) tocItems.push({ id: "cost", label: costRows ? "비용 기준 (개략)" : "견적 구성과 비용 요인" });
    if (checklist) tocItems.push({ id: "checklist", label: "계약 전 체크리스트" });
    if (cautions) tocItems.push({ id: "caution", label: "주의할 점" });
    if (faq) tocItems.push({ id: "faq", label: "자주 묻는 질문" });
    var toc = '<nav class="toc" aria-label="목차"><strong>목차</strong><ol>' +
      tocItems.map(function (t) {
        return '<li><a href="#' + esc(t.id) + '">' + esc(t.label.replace(/^\d+\.\s*/, "")) + "</a></li>";
      }).join("") + "</ol></nav>";

    // 다른 가이드: 같은 대분류 글을 먼저
    var others = window.GUIDES.filter(function (x) { return x.slug !== g.slug; });
    var moreGuides = others.filter(function (x) { return x.categoryId === g.categoryId; })
      .concat(others.filter(function (x) { return x.categoryId !== g.categoryId; }))
      .slice(0, 3);

    return (
      '<div class="wrap">' +
        crumbs([
          { label: "홈", path: "" },
          { label: "공정 가이드", path: "guides/" },
          { label: proc ? proc.name : g.title }
        ]) +
        '<article class="article">' +
          '<header class="article-head">' +
            '<span class="eyebrow">' + esc(cat ? cat.name : "공정 가이드") + "</span>" +
            "<h1>" + esc(g.title) + "</h1>" +
            '<div class="article-meta">' +
              "<span>공정: " + esc(proc ? proc.name : "-") + "</span>" +
              "<span>읽는 시간 " + esc(readMinutes(g)) + "분</span>" +
              '<span>최종 수정 <time datetime="' + esc(g.updated) + '">' + esc(g.updated) + "</time></span>" +
            "</div>" +
          "</header>" +
          '<div class="article-body">' +
            intro + toc + sections + costTable +
            scheduleLinkBox(g.processId) +
            adSlot(state, "guideBottom", "가이드 본문 중간") +
            checklist + cautions + faq +
            relatedHTML +
            adSlot(state, "guideBottom", "가이드 본문 하단") +
          "</div>" +
        "</article>" +
        '<section class="section" style="margin-top:26px">' +
          '<div class="section-head"><h2>다른 공정 가이드</h2><a class="more" href="' + link("guides/") + '">전체 보기 ›</a></div>' +
          '<div class="guide-grid">' + moreGuides.map(guideCard).join("") + "</div>" +
        "</section>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 공정 일정표 ---------------- */
  // 정적 HTML에는 공정 목록과 기본 기간만 그립니다. 날짜 계산·저장·CSV·인쇄는 app.js(setupSchedule)가 맡습니다.
  function scheduleLinkBox(processId) {
    return (
      '<div class="notice-box sched-cta">' +
        "<strong>공사 날짜를 미리 잡아 보세요</strong>" +
        "시작일만 고르면 25개 공정이 실제 시공 순서대로 권장 기간과 날짜가 채워지는 일정표가 있습니다. CSV로 받아 엑셀에서 열거나 A4로 인쇄할 수 있습니다. " +
        '<a href="' + link("schedule/" + (processId ? "#proc-" + processId : "")) + '">공정 일정표 열기 ›</a>' +
      "</div>"
    );
  }

  function renderSchedule(state) {
    var no = 0;
    // 실제 시공 순서(data/categories.js 의 SCHEDULE_ORDER)로 묶어 그립니다
    var body = window.SCHEDULE_ORDER.map(function (ph, pi) {
      return (
        '<tbody class="sched-group">' +
          '<tr class="sched-cat"><th colspan="6" scope="colgroup"><span class="s-phase">' + (pi + 1) + "단계</span> " + esc(ph.phase) + "</th></tr>" +
          ph.steps.map(function (step) {
            var p = window.PROCESS_INDEX[step.id];
            no += 1;
            var g = guideForProcess(p.id);
            var on = (p.days || 0) > 0;
            var days = on ? p.days : 1;
            return (
              '<tr class="sched-row' + (on ? "" : " is-off") + '" id="proc-' + esc(p.id) + '" data-id="' + esc(p.id) + '" data-phase="' + esc(ph.phase) + '" data-days="' + days + '" data-on="' + (on ? 1 : 0) + '">' +
                '<td class="s-on-cell"><input type="checkbox" class="s-on"' + (on ? " checked" : "") + ' aria-label="' + esc(p.name) + ' 일정에 넣기" /></td>' +
                '<td class="s-name">' +
                  '<span class="s-no">' + (no < 10 ? "0" : "") + no + "</span>" +
                  "<strong>" + esc(p.name) + "</strong>" +
                  (g ? '<a class="s-guide" href="' + link("guide/" + g.slug + "/") + '">가이드</a>' : "") +
                  '<small class="s-sub">' + esc(p.categoryName) + (step.note ? " · " + esc(step.note) : "") + "</small>" +
                  '<div class="s-vendor" data-find="' + esc(link("process/" + p.id + "/")) + '"></div>' +
                "</td>" +
                '<td class="s-days-cell" data-label="기간"><input type="number" class="s-days" min="1" max="90" value="' + days + '" inputmode="numeric" aria-label="' + esc(p.name) + ' 작업일 수" /><span>일</span></td>' +
                '<td data-label="시작"><input type="date" class="s-start" aria-label="' + esc(p.name) + ' 시작일" /><button type="button" class="s-auto" hidden title="앞 공정에 맞춰 자동 계산">자동</button></td>' +
                '<td data-label="종료"><input type="date" class="s-end" aria-label="' + esc(p.name) + ' 종료일" /></td>' +
                '<td class="s-memo-cell" data-label="메모"><input type="text" class="s-memo" maxlength="80" placeholder="예: 견적 3곳 비교, 자재 주문" aria-label="' + esc(p.name) + ' 메모" /></td>' +
              "</tr>"
            );
          }).join("") +
        "</tbody>"
      );
    }).join("");

    return (
      '<div class="wrap">' +
        '<div class="sched-screen">' +
          crumbs([{ label: "홈", path: "" }, { label: "공정 일정표" }]) +
          '<div class="page-head"><h1>셀프 인테리어 공정 일정표</h1>' +
            "<p>공사 시작일을 고르면 25개 공정이 실제 시공 순서(철거 → 설비·전기·창호 → 방수·목공 → 타일·욕실 → 벽·바닥 마감 → 가구·설치 → 마무리)대로 권장 기간과 날짜가 채워집니다. 하지 않는 공정은 끄고, 날짜와 메모는 직접 고칠 수 있습니다. " +
            "업체 상세 페이지에서 <strong>일정에 담기</strong>를 누르면 그 공정 칸에 업체 이름이 붙어, 날짜를 다시 짤 필요 없이 업체만 바꿔 담을 수 있습니다.</p></div>" +

          '<section class="sched-panel" aria-label="일정표 설정">' +
            '<div class="sched-controls">' +
              '<label class="sched-start"><span>공사 시작일</span><input type="date" id="sStart" /></label>' +
              '<label class="check"><input type="checkbox" id="sSkipWeekend" /> 주말(토·일)은 작업일에서 빼기</label>' +
            "</div>" +
            '<p class="sched-summary" id="sSummary" role="status">시작일을 고르면 날짜가 채워집니다.</p>' +
            '<div class="sched-actions">' +
              '<button type="button" class="submit-btn" id="sCsv">CSV 다운로드 (엑셀)</button>' +
              '<button type="button" class="ghost-btn" id="sPrintBtn">인쇄 / PDF 저장</button>' +
              '<button type="button" class="ghost-btn" id="sReset">처음 상태로</button>' +
            "</div>" +
            '<p class="sched-saved" id="sSaved">입력한 내용은 이 브라우저에 자동 저장됩니다.</p>' +
          "</section>" +

          '<div class="sched-table-wrap">' +
            '<table class="sched-table">' +
              '<thead><tr><th scope="col">사용</th><th scope="col">공정</th><th scope="col">기간</th><th scope="col">시작일</th><th scope="col">종료일</th><th scope="col">메모</th></tr></thead>' +
              body +
            "</table>" +
          "</div>" +

          '<div class="cost-note sched-note">' +
            "<strong>기간은 예시 기본값입니다.</strong> 25평 아파트 전체 공사를 가정한 작업일 수로, 가이드에 기간이 적힌 공정은 그 범위 안에서 정했습니다. " +
            "실제 기간은 현장 상태, 업체 일정, 자재 수급, 방수·미장 양생 시간에 따라 달라지니 견적 때 업체와 꼭 확인하세요. " +
            "순서는 공정 가이드에 적힌 선후 관계(배관·배선은 목공 전, 목공은 도배 전, 방수 후 타일, 줄눈은 청소 전 등)를 따른 일반적인 흐름입니다. " +
            "실제 현장에서는 여러 공정이 겹쳐 진행되거나, 전기·에어컨처럼 배선·배관과 기구 설치가 두 번에 나뉘기도 하니 업체 일정에 맞춰 시작일을 직접 고치세요. " +
            "턴키·종합인테리어는 업체가 전체 일정을 관리하는 방식이라 기본으로 꺼 두었습니다." +
          "</div>" +
          '<p class="sched-privacy">일정표 내용은 이 브라우저에만 저장되며 ' + esc(brand()) + " 서버로 전송되지 않습니다. 브라우저 데이터를 지우면 함께 지워집니다.</p>" +

          '<section class="section">' +
            '<div class="section-head"><h2>공정별 가이드</h2><a class="more" href="' + link("guides/") + '">전체 가이드 보기 ›</a></div>' +
            '<div class="guide-grid">' + window.GUIDES.slice(0, 3).map(guideCard).join("") + "</div>" +
          "</section>" +
        "</div>" +
        '<div class="sched-print" id="sPrintArea" aria-hidden="true"></div>' +
      "</div>"
    );
  }

  /* ---------------- 화면: 입점 안내 ---------------- */
  /* ---------------- 입점 신청 폼 ---------------- */
  // 제출 방식: SITE.joinForm.endpoint 가 있으면 그 주소로 전송(외부 폼 수신 서비스),
  //           비어 있으면 메일 앱으로 보내기(mailto) + 내용 복사.
  // 신청서는 '입점 문의'일 뿐이며, 게시 동의서는 접수 후 별도로 받습니다.
  var JOIN_MAX_PROCESSES = 5;
  var JOIN_INTRO_MAX = 30;

  function joinFormHTML() {
    var s = window.SITE || {};
    var jf = s.joinForm || {};
    var action = jf.endpoint ? esc(jf.endpoint) : "mailto:" + esc(s.contactEmail || "");
    var enc = jf.endpoint ? "" : ' enctype="text/plain"';

    var procGroups = window.CATEGORIES.map(function (c) {
      return '<fieldset class="check-group"><legend>' + esc(c.name) + "</legend>" +
        c.processes.map(function (p) {
          return '<label class="check"><input type="checkbox" name="processes" value="' + esc(p.name) + '" /> ' + esc(p.name) + "</label>";
        }).join("") + "</fieldset>";
    }).join("");

    var regionChecks = realRegions().map(function (r) {
      return '<label class="check"><input type="checkbox" name="regions" value="' + esc(r.name) + '" /> ' + esc(r.name) + "</label>";
    }).join("");

    return (
      '<form class="join-form" id="joinForm" action="' + action + '" method="post"' + enc + " novalidate>" +
        '<div class="form-grid">' +
          field("company", "업체명", '<input id="f-company" name="company" type="text" autocomplete="organization" required maxlength="40" />', "사업자등록증상 상호와 같게 적어 주세요.") +
          field("owner", "대표자명", '<input id="f-owner" name="owner" type="text" autocomplete="name" required maxlength="20" />') +
          field("bizno", "사업자등록번호", '<input id="f-bizno" name="bizno" type="text" inputmode="numeric" placeholder="000-00-00000" required maxlength="12" />', "개인사업자·법인 모두 가능합니다.") +
          field("phone", "게시용 대표 연락처", '<input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" required maxlength="13" />', "게시에 동의할 번호 1개. 실제 게시는 동의서 확인 후에만 합니다.") +
          field("email", "회신 받을 이메일 (선택)", '<input id="f-email" name="email" type="email" autocomplete="email" maxlength="60" />') +
          field("intro", "한 줄 소개", '<input id="f-intro" name="intro" type="text" required maxlength="' + JOIN_INTRO_MAX + '" />' +
            '<span class="counter" data-count-for="f-intro">0/' + JOIN_INTRO_MAX + "</span>", "30자 이내. 과장·최상급 표현(최고, 1위 등)은 쓰지 않습니다.") +
        "</div>" +

        '<div class="field"><span class="field-label">주력 공정 <em>(최대 ' + JOIN_MAX_PROCESSES + '개)</em></span>' +
          '<div class="check-groups" id="f-processes">' + procGroups + "</div></div>" +

        '<div class="field"><span class="field-label">서비스 지역 <em>(복수 선택)</em></span>' +
          '<div class="check-row" id="f-regions">' + regionChecks + "</div>" +
          field("area", "세부 지역 (선택)", '<input id="f-area" name="area" type="text" placeholder="예: 서울 강서·양천, 경기 부천" maxlength="60" />') +
        "</div>" +

        field("message", "추가 문의 (선택)", '<textarea id="f-message" name="message" rows="4" maxlength="800"></textarea>', "배너 이미지는 접수 후 안내드리는 메일로 받습니다.") +

        // 스팸 방지 (사람에게는 보이지 않음)
        '<div class="hp" aria-hidden="true"><label>비워 두세요 <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" /></label></div>' +

        '<div class="consent-box">' +
          "<strong>개인정보 수집·이용 동의 (필수)</strong>" +
          "<ul>" +
            "<li>수집 항목: 업체명, 대표자명, 사업자등록번호, 연락처, 이메일(선택), 서비스 지역·공정, 소개 문구, 문의 내용</li>" +
            "<li>이용 목적: 입점 신청 확인, 게시 동의 절차 안내, 문의 회신</li>" +
            "<li>보유 기간: 처리 완료 후 1년 보관 뒤 파기, 삭제 요청 시 즉시 파기</li>" +
            "<li>동의를 거부할 수 있으며, 거부 시 입점 신청을 접수할 수 없습니다.</li>" +
          "</ul>" +
          '<label class="check"><input type="checkbox" id="f-consent" name="consent" value="동의함" required /> 위 내용에 동의합니다.</label>' +
          '<p class="consent-note">신청서만으로는 게시되지 않습니다. 접수 후 담당자가 내용을 확인하고 <strong>게시 동의서</strong>를 별도로 안내드리며, 동의서 확인 뒤에만 게시합니다. ' +
            '자세한 내용은 <a href="' + link("privacy/") + '">개인정보처리방침</a>을 확인하세요.</p>' +
        "</div>" +

        '<div class="form-msg" id="joinMsg" role="status" aria-live="polite"></div>' +
        '<div class="form-actions">' +
          '<button type="submit" class="submit-btn">' + (jf.endpoint ? "입점 신청 보내기" : "메일로 신청하기") + "</button>" +
          '<span class="form-hint">' + (jf.endpoint ? "제출 후 영업일 2일 안에 연락드립니다." :
            "메일 앱이 열리며 작성한 내용이 채워집니다. 메일 앱이 없으면 내용을 복사해 " + esc(s.contactEmail || "") + " 로 보내 주세요.") + "</span>" +
        "</div>" +
      "</form>"
    );

    function field(id, label, control, hint) {
      return '<div class="field"><label class="field-label" for="f-' + id + '">' + esc(label) + "</label>" + control +
        (hint ? '<span class="field-hint">' + esc(hint) + "</span>" : "") + "</div>";
    }
  }

  function renderJoin(state) {
    var benefits = [
      { icon: "💰", title: "등록비 0원", body: "시범 운영 기간에는 등록비·수수료 없이 소개합니다." },
      { icon: "🎯", title: "공정 단위 노출", body: "25개 세부 공정별 목록에 정확히 노출됩니다." },
      { icon: "🔒", title: "동의 기반 게시", body: "업체가 확인·동의한 정보만 게시합니다." },
      { icon: "✏️", title: "언제든 수정", body: "문구·연락처 변경, 게시 중단 요청을 바로 반영합니다." }
    ].map(function (b) {
      return '<div class="benefit"><span class="b-icon">' + b.icon + "</span>" +
        "<strong>" + esc(b.title) + "</strong><p>" + esc(b.body) + "</p></div>";
    }).join("");

    var specs = '<div class="table-wrap"><table class="data"><thead><tr>' +
      "<th>구분</th><th>권장 규격</th><th>비율</th><th>용량</th><th>노출 위치</th></tr></thead><tbody>" +
      window.BANNER_SPECS.map(function (s) {
        return '<tr><td data-label="구분">' + esc(s.type) + '</td><td data-label="권장 규격" class="price">' + esc(s.size) +
          '</td><td data-label="비율">' + esc(s.ratio) + '</td><td data-label="용량">' + esc(s.weight) +
          '</td><td data-label="노출 위치">' + esc(s.where) + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    var fields = '<div class="table-wrap"><table class="data"><thead><tr>' +
      "<th>항목</th><th>안내</th></tr></thead><tbody>" +
      window.JOIN_FIELDS.map(function (f) {
        return '<tr><td data-label="항목">' + esc(f.label) + '</td><td data-label="안내">' + esc(f.note) + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    var steps = [
      { title: "신청", body: "아래 항목을 회신하거나 문의 채널로 연락" },
      { title: "확인", body: "담당자 확인 후 개인정보 게시 동의서 안내" },
      { title: "확정", body: "소개 문구·배너 이미지 확정" },
      { title: "게시", body: "해당 공정·지역 목록에 게시 (영업일 2일 내)" }
    ].map(function (s) {
      return '<div class="step"><strong>' + esc(s.title) + "</strong><p>" + esc(s.body) + "</p></div>";
    }).join("");

    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "입점 안내" }]) +

        '<section class="join-hero">' +
          "<h1>" + esc(brand()) + " 입점 안내</h1>" +
          "<p>공정 하나를 전문으로 하는 업체가 지역 이용자에게 정확히 닿도록, 25개 세부 공정별 목록으로 소개합니다. " +
            "게시되는 모든 정보는 업체가 직접 확인하고 동의한 내용만 올라갑니다.</p>" +
        "</section>" +

        '<div class="benefit-grid">' + benefits + "</div>" +

        '<section class="section" id="apply">' +
          '<div class="section-head"><h2>입점 신청</h2><p>필수 항목만 적어도 됩니다 · 영업일 2일 안에 연락</p></div>' +
          joinFormHTML() +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>업체에 보낼 제안 문구</h2><p>그대로 복사해 문자·메일로 보낼 수 있습니다</p></div>' +
          '<div class="proposal-box">' +
            "<header><h2>제안 문구 (수정 가능)</h2>" +
              '<button type="button" class="copy-btn" id="copyProposal">문구 복사</button>' +
            "</header>" +
            '<textarea class="proposal-text" id="proposalText" spellcheck="false" aria-label="입점 제안 문구">' + esc(window.JOIN_PROPOSAL) + "</textarea>" +
            '<p style="margin:10px 0 0;font-size:12.5px;color:var(--ink-3)">' +
              "※ 발송 전 사업자 정보·연락처·수수료 조건을 확인하세요. 수수료를 받는 구조로 바꾸면 사업자등록·세금계산서 발급 의무가 생깁니다." +
            "</p>" +
          "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>배너 규격</h2><p>권장 규격이며, 비율만 맞으면 조정 가능합니다</p></div>' +
          specs +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>신청 항목</h2><p>최소 항목만 받습니다</p></div>' +
          fields +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>진행 순서</h2><p>영업일 기준 2~3일</p></div>' +
          '<div class="steps">' + steps + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="notice-box">' +
            "<strong>운영 원칙</strong>" +
            "① 업체의 사전 동의 없이 상호·개인 연락처를 게시하지 않습니다. " +
            "② 동의는 서면 또는 전자 방식으로 받고, 철회 요청 시 즉시 게시를 중단합니다. " +
            "③ 시공·계약의 당사자는 업체와 이용자이며, 사이트는 정보 안내만 담당합니다. " +
            "④ 과장·최상급 표현, 허위 경력은 게시하지 않습니다." +
          "</div>" +
        "</section>" +

        adSlot(state, "sidebar", "입점 안내 하단") +
      "</div>"
    );
  }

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

  /* 원문에 덧붙이는 항목 (원문은 줄이거나 바꾸지 않습니다) */
  function contactLine() {
    var s = window.SITE || {};
    return "<p>문의: " + esc(s.contactEmail || "") + (s.contactHours ? " (" + esc(s.contactHours) + ")" : "") +
      ' · <a href="' + link("contact/") + '">문의 안내 페이지</a></p>';
  }
  var POLICY_ADDENDUM = {
    terms: function () {
      return "<h3>제8조 (문의)</h3>" + contactLine();
    },
    privacy: function () {
      return "<h3>9. Google 광고 쿠키 안내</h3>" +
        "<p>Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자가 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 게재할 수 있습니다. " +
        "Google은 광고 쿠키를 사용해 이용자에게 맞춤 광고를 제공합니다.</p>" +
        "<p>이용자는 <a href=\"https://adssettings.google.com\" target=\"_blank\" rel=\"noopener\">Google 광고 설정</a>에서 맞춤 광고를 해제할 수 있으며, " +
        "Google의 광고 쿠키 사용 방식은 <a href=\"https://policies.google.com/technologies/ads?hl=ko\" target=\"_blank\" rel=\"noopener\">Google 광고 정책</a>에서 확인할 수 있습니다. " +
        "또한 브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있습니다.</p>" +
        "<h3>10. 입점 신청서 처리</h3>" +
        "<p>입점 신청 화면에서는 업체명, 대표자명, 사업자등록번호, 연락처, 이메일(선택), 서비스 지역·공정, 소개 문구, 문의 내용을 받으며, 입점 확인·게시 동의 절차 안내·회신에만 이용합니다. " +
        "신청서 제출만으로 업체 정보가 게시되지 않으며, 게시는 별도의 게시 동의서를 확인한 뒤에만 합니다." +
        ((window.SITE && window.SITE.joinForm && window.SITE.joinForm.provider)
          ? " 신청서 수신을 위해 " + esc(window.SITE.joinForm.provider) + "의 폼 수신 서비스를 이용하며, 해당 업체에 신청서 보관을 위탁합니다."
          : " 신청서는 이메일로 접수됩니다.") + "</p>" +
        "<h3>11. 공정 일정표 저장</h3>" +
        "<p>공정 일정표에 입력한 시작일·공정 선택·날짜·메모는 이용자의 브라우저 저장소(localStorage)에만 저장되며, 운영자 서버로 전송되거나 수집되지 않습니다. " +
        "브라우저의 사이트 데이터를 삭제하거나 일정표의 '처음 상태로' 버튼을 누르면 지워집니다.</p>" +
        "<h3>12. 개인정보 보호 문의</h3>" +
        "<p>개인정보 열람·정정·삭제, 업체 정보 게시 중단 요청은 아래 연락처로 접수하며, 접수 후 영업일 2일 이내에 처리 결과를 안내합니다.</p>" +
        contactLine();
    }
  };
  var DRAFT_MARK = "<p style='color:#7b8798;font-size:12.5px'>";
  function policyFull(key) {
    var p = POLICY[key];
    if (!p) return null;
    var add = POLICY_ADDENDUM[key] ? POLICY_ADDENDUM[key]() : "";
    var i = p.body.lastIndexOf(DRAFT_MARK);
    var body = i === -1 ? p.body + add : p.body.slice(0, i) + add + p.body.slice(i);
    return { title: p.title, body: body };
  }

  /* ---------------- 화면: 약관·개인정보처리방침 (정적 페이지) ---------------- */
  function renderPolicy(key) {
    var p = policyFull(key);
    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: p.title }]) +
        '<article class="article">' +
          '<header class="article-head"><h1>' + esc(p.title) + "</h1>" +
            '<div class="article-meta"><span>시행일 ' + esc((window.SITE && window.SITE.updatedAt) || "") + "</span></div>" +
          "</header>" +
          '<div class="article-body policy-body">' + p.body + "</div>" +
        "</article>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 사이트 소개 ---------------- */
  function renderAbout() {
    var b = esc(brand());
    var stats = "<li>전국 17개 시·도, 6대 분류 25개 세부 공정</li>" +
      "<li>공정 가이드 " + window.GUIDES.length + "편 (공정별 범위·견적 구성·체크리스트·주의사항·FAQ)</li>";
    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "사이트 소개" }]) +
        '<article class="article">' +
          '<header class="article-head"><span class="eyebrow">About</span><h1>' + b + " 소개</h1></header>" +
          '<div class="article-body">' +
            "<p>" + b + "은 인테리어를 준비하는 사람이 공정 단위로 정보를 찾고, 그 공정을 맡을 업체를 지역별로 확인할 수 있도록 만든 정보 사이트입니다. " +
              "집 전체 리모델링부터 욕실 하나, 싱크대 하나를 바꾸는 작은 공사까지, 공사는 결국 철거·목공·도배·타일·설비 같은 공정의 조합입니다. " +
              "공정마다 무엇을 확인해야 하는지 알면 견적을 비교하기 쉬워지고, 공사 중 분쟁도 줄어듭니다.</p>" +
            "<ul>" + stats + "</ul>" +

            '<h2 id="principles">운영 원칙</h2>' +
            '<ul class="check-list">' +
              "<li>업체의 <strong>사전 동의</strong>를 받은 정보만 게시합니다. 동의 없이 상호·개인 연락처를 게시하지 않으며, 게시 중단 요청은 영업일 2일 이내에 반영합니다.</li>" +
              "<li>업체에게 등록비·수수료를 받지 않습니다. 사이트 운영 비용은 광고 수익으로 충당합니다.</li>" +
              "<li>" + b + "은 공사 계약의 당사자나 중개인이 아닙니다. 견적·계약·시공·하자 보수는 이용자와 업체 사이에서 이루어집니다.</li>" +
              "<li>업체 소개 문구에는 과장·최상급 표현과 확인되지 않은 경력을 쓰지 않습니다.</li>" +
            "</ul>" +

            '<h2 id="content">가이드 작성 기준</h2>' +
            "<p>공정 가이드는 공정의 범위, 앞뒤 공정과의 순서, 견적서에서 확인할 항목, 계약 전 체크리스트, 자주 생기는 문제를 중심으로 작성합니다. " +
              "특정 업체나 제품을 홍보하는 글은 싣지 않습니다.</p>" +
            "<p>비용은 지역·시점·현장 조건에 따라 차이가 크기 때문에, 금액 범위는 기준과 시점을 밝힌 예시로만 제시하고, 근거가 확인되지 않은 공정은 금액 대신 견적 구성 항목과 금액을 바꾸는 요인을 정리합니다. " +
              "법령·제도와 관련된 내용은 일반적인 안내이며, 실제 적용은 관할 기관과 전문가에게 확인하시기 바랍니다.</p>" +
            "<p>글마다 최종 수정일을 표시하고, 내용 오류나 바뀐 기준을 알려 주시면 확인 후 수정합니다.</p>" +

            '<h2 id="ads">광고 운영</h2>' +
            "<p>사이트에는 Google AdSense 등 제3자 광고가 게재될 수 있습니다. 광고 영역은 '광고' 표시로 본문·업체 정보와 구분하며, 광고는 업체 목록의 순서나 가이드 내용에 영향을 주지 않습니다. " +
              '광고 쿠키에 관한 내용은 <a href="' + link("privacy/") + '">개인정보처리방침</a>에서 확인할 수 있습니다.</p>' +

            '<h2 id="sample">현재 업체 정보에 대해</h2>' +
            "<p>현재 업체 목록은 입점 동의 절차를 준비하는 단계라 모두 <strong>샘플</strong>로 표시되어 있습니다. 실제 업체 정보는 동의를 받은 뒤에만 게시합니다.</p>" +

            '<div class="notice-box" style="margin-top:22px"><strong>문의</strong>' +
              '이용 문의, 정보 오류 신고, 업체 입점·게시 중단 요청은 <a href="' + link("contact/") + '">문의 안내</a>를 참고해 주세요.</div>' +
          "</div>" +
        "</article>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 문의 ---------------- */
  function renderContact() {
    var s = window.SITE || {};
    var email = esc(s.contactEmail || "");
    var rows = [
      { t: "이용 문의·정보 오류 신고", d: "가이드 내용 오류, 바뀐 기준, 사이트 이용 중 불편한 점을 알려 주세요. 해당 글의 주소를 함께 보내 주시면 빠르게 확인할 수 있습니다." },
      { t: "업체 입점 문의", d: "업체명, 주력 공정, 서비스 지역을 적어 보내 주세요. 게시 동의 절차를 안내해 드립니다. 자세한 내용은 입점 안내를 참고하세요." },
      { t: "게시 정보 수정·중단 요청", d: "게시된 업체 정보의 수정이나 게시 중단을 요청하시면 확인 후 영업일 2일 이내에 반영합니다." },
      { t: "개인정보 관련 요청", d: "개인정보 열람·정정·삭제 요청은 개인정보처리방침의 절차에 따라 처리합니다." }
    ].map(function (r) {
      return '<div class="benefit"><strong>' + esc(r.t) + "</strong><p>" + esc(r.d) + "</p></div>";
    }).join("");
    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", path: "" }, { label: "문의" }]) +
        '<div class="page-head"><h1>문의 안내</h1>' +
          "<p>" + esc(brand()) + "은 공사 계약·시공의 당사자가 아니므로, 견적·시공·하자에 관한 문의는 해당 업체에 직접 해 주세요.</p></div>" +
        '<div class="notice-box" style="margin-bottom:22px"><strong>이메일</strong>' +
          '<a href="mailto:' + email + '">' + email + "</a>" +
          (s.contactHours ? '<br><span style="font-size:13px;color:var(--ink-3)">답변 시간: ' + esc(s.contactHours) + "</span>" : "") +
        "</div>" +
        '<div class="benefit-grid">' + rows + "</div>" +
        '<p style="margin-top:18px;font-size:13.5px;color:var(--ink-3)">관련 문서: ' +
          '<a href="' + link("join/") + '">입점 안내</a> · <a href="' + link("privacy/") + '">개인정보처리방침</a> · <a href="' + link("terms/") + '">이용약관</a></p>' +
      "</div>"
    );
  }

  /* ---------------- 404 ---------------- */
  function renderNotFound() {
    return notFound("페이지를 찾을 수 없습니다",
      "주소가 바뀌었거나 삭제된 페이지입니다. 홈에서 공정이나 가이드를 다시 찾아 주세요.", "", "홈으로");
  }

  /* ---------------- 라우트 → 화면 ---------------- */
  /* 업체 시공 사진: gallery 필드가 있으면 그대로, 없으면 샘플 그림 묶음에서 공정에 맞춰 */
  function vendorGallery(v) {
    if (v.gallery && v.gallery.length) return v.gallery.map(function (g) { return { src: g.src, alt: g.alt || v.name + " 시공 사진", sample: false }; });
    var G = window.SAMPLE_GALLERY;
    if (!G) return [];
    var seen = {};
    function shot(proc, k) {
      var src = G.dir + proc + "-" + k + ".svg";
      if (seen[src] || src === v.image) return null;
      seen[src] = true;
      return { src: src, alt: procName(proc) + " 시공 예시 (샘플 그림, 실제 사진 아님)", caption: procName(proc) + " 시공 예시", sample: true };
    }
    // 업체가 하는 공정을 번갈아: 가까이 찍은 컷(4·5) → 다른 색·방향(1~3)
    var mixed = [];
    [4, 5, 1, 2, 3].forEach(function (k) {
      v.processes.forEach(function (p) { var x = shot(p, k); if (x) mixed.push(x); });
    });
    // 모자라면 같은 대분류의 다른 공정
    var cat = catOf(v.processes[0]);
    if (cat) cat.processes.forEach(function (p) {
      if (v.processes.indexOf(p.id) === -1) { var x = shot(p.id, 4); if (x) mixed.push(x); }
    });
    return mixed.slice(0, G.perVendor || 6);
  }

  function galleryHTML(v) {
    var shots = vendorGallery(v);
    if (!shots.length) return "";
    var sample = shots.some(function (x) { return x.sample; });
    return (
      '<section class="section">' +
        '<div class="section-head"><h2>시공 사진</h2><p>' + shots.length + "장" + (sample ? " · 시안용 샘플 그림" : "") + " · 누르면 크게 보기</p></div>" +
        '<div class="vd-gallery" data-gallery>' +
          shots.map(function (x, i) {
            return '<button type="button" class="vd-shot' + (i === 0 ? " is-wide" : "") + '" data-index="' + i + '" aria-label="' + esc(x.caption || x.alt) + ' 크게 보기">' +
              '<img src="' + asset(x.src) + '" alt="' + esc(x.alt) + '" loading="lazy" width="480" height="300" />' +
              (x.caption ? '<span class="vd-cap">' + esc(x.caption) + "</span>" : "") +
            "</button>";
          }).join("") +
        "</div>" +
      "</section>"
    );
  }

  /* ---------------- 화면: 업체 상세 ---------------- */
  /* 업체 상세: 내 공사 일정표에 담기 (동작은 app.js setupPick — 일정표와 같은 저장소에 업체만 붙이고 날짜·메모는 건드리지 않음) */
  function vendorPickHTML(v) {
    var btns = v.processes.filter(function (id) { return window.PROCESS_INDEX[id]; }).map(function (id) {
      return '<button type="button" class="pick-btn" data-proc="' + esc(id) + '" aria-pressed="false">' +
        '<span class="pick-ico" aria-hidden="true">＋</span><span class="pick-txt">' + esc(procName(id)) + " 일정에 담기</span></button>";
    }).join("");
    return (
      '<div class="vd-pick" data-pick data-vendor="' + esc(v.id) + '">' +
        '<p class="vd-pick-head"><strong>내 공사 일정표에 담기</strong>' +
          "담아 두면 일정표의 그 공정 칸에 업체 이름과 연락처가 붙어요. 나중에 이름이 기억나지 않아도 일정표에서 바로 다시 찾을 수 있고, 이미 짜 둔 날짜·메모는 그대로 유지돼요.</p>" +
        '<div class="vd-pick-btns">' + btns + "</div>" +
        '<p class="vd-pick-msg" role="status" aria-live="polite"></p>' +
      "</div>"
    );
  }

  function renderVendor(id, state) {
    var v = findVendor(id);
    if (!v) return notFound("업체를 찾을 수 없습니다", "게시가 끝났거나 주소가 바뀐 업체입니다.", "vendors/", "업체 찾기로");

    var mainProc = window.PROCESS_INDEX[v.processes[0]];
    var cat = catOf(v.processes[0]);
    var r = window.REGION_INDEX[v.region];
    var listPath = "process/" + mainProc.id + "/";
    var regionQs = r ? "?region=" + esc(v.region) : "";

    var crumbItems = [{ label: "홈", path: "" }, { label: "업체 찾기", path: "vendors/" }];
    if (cat) crumbItems.push({ label: cat.name, path: "category/" + cat.id + "/" });
    crumbItems.push({ label: mainProc.name, path: listPath });
    crumbItems.push({ label: v.name });

    var procLinks = v.processes.map(function (p) {
      return '<a href="' + link("process/" + p + "/") + '">' + esc(procName(p)) + "</a>";
    }).join(", ");

    // 문의 전 확인할 것 — 이 업체의 대표 공정 가이드 체크리스트에서
    var guide = guideForProcess(mainProc.id);
    var checks = guide && guide.checklist ? guide.checklist.slice(0, 5) : [];
    var askBlock = checks.length
      ? '<section class="section">' +
          '<div class="section-head"><h2>문의 전에 확인할 것</h2><p>' + esc(mainProc.name) + " 가이드 체크리스트에서</p></div>" +
          '<ul class="check-list">' + checks.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
          '<a class="more" href="' + link("guide/" + guide.slug + "/") + '">' + esc(guide.title) + " 전체 읽기 ›</a>" +
        "</section>"
      : "";

    // 관련 가이드 (업체가 하는 공정마다 1편)
    var guides = v.processes.map(guideForProcess).filter(Boolean)
      .filter(function (g, i, a) { return a.indexOf(g) === i; }).slice(0, 3);

    // 같은 공정 다른 업체 (같은 지역 먼저)
    var others = window.VENDORS.filter(function (x) {
      return x.id !== v.id && !x.premium && x.processes.indexOf(mainProc.id) !== -1;
    }).sort(function (a, b) { return (b.region === v.region) - (a.region === v.region); }).slice(0, 3);

    return (
      '<div class="wrap">' +
        crumbs(crumbItems) +
        '<section class="vd-hero">' +
          '<div class="vd-media vendor-media">' + vendorMedia(v, cat, false) + "</div>" +
          '<div class="vd-info">' +
            '<div class="vendor-badges">' + vendorBadges(v) + "</div>" +
            '<div class="vd-title"><h1>' + esc(v.name) + "</h1>" + vendorStatusTag(v) + "</div>" +
            '<p class="vd-tagline">' + esc(v.tagline) + "</p>" +
            '<dl class="vd-facts">' +
              "<div><dt>활동 지역</dt><dd>" + esc(v.area || "") + (r ? " (" + esc(r.full || r.name) + ")" : "") + "</dd></div>" +
              "<div><dt>시공 공정</dt><dd>" + procLinks + "</dd></div>" +
              "<div><dt>연락처</dt><dd>" + PHONE_ICON + " " + esc(window.SAMPLE_PHONE) + ' <span class="vd-muted">샘플 번호</span></dd></div>' +
            "</dl>" +
            '<div class="vd-actions">' +
              '<a class="vendor-cta" href="' + link("join/") + '#apply">입점·정보 문의</a>' +
              '<a class="ghost-btn" href="' + link(listPath) + regionQs + '">' + esc((r ? r.name + " " : "") + mainProc.name) + " 업체 더 보기</a>" +
            "</div>" +
            vendorPickHTML(v) +
          "</div>" +
        "</section>" +

        '<div class="notice-box vd-notice"><strong>이용 안내</strong>' +
          "등록된 업체 정보와 사진은 모두 시안용 샘플이며, 실제 업체가 아닙니다. " +
          esc(brand()) + "은 업체 정보를 안내만 하고 중개·시공의 당사자가 아닙니다. 견적·계약·시공·하자 보수는 업체와 직접 확인하세요." +
        "</div>" +

        galleryHTML(v) +
        adSlot(state, "listTop", "업체 상세 상단") +
        askBlock +
        (guides.length
          ? '<section class="section"><div class="section-head"><h2>견적 전에 읽어 볼 가이드</h2>' +
              '<a class="more" href="' + link("guides/") + '">전체 보기 ›</a></div>' +
              '<div class="guide-grid">' + guides.map(guideCard).join("") + "</div></section>"
          : "") +
        '<section class="section"><div class="section-head"><h2>공사 일정 미리 잡기</h2></div>' +
          '<div class="notice-box">' + esc(mainProc.name) + "이 전체 공사 순서에서 언제 들어가는지 일정표에서 확인해 보세요. " +
          '<a href="' + link("schedule/") + "#proc-" + esc(mainProc.id) + '">공정 일정표에서 보기 ›</a></div>' +
        "</section>" +
        (others.length
          ? '<section class="section"><div class="section-head"><h2>' + esc(mainProc.name) + " 다른 업체</h2>" +
              '<a class="more" href="' + link(listPath) + '">전체 보기 ›</a></div>' +
              '<div class="vendor-grid">' + others.map(vendorCard).join("") + "</div></section>"
          : "") +
        adSlot(state, "listMiddle", "업체 상세 하단") +
      "</div>"
    );
  }

  function renderRoute(route, state) {
    switch (route.name) {
      case "home": return renderHome(state);
      case "vendors":
      case "category":
      case "process": return renderList(route, state);
      case "guides": return renderGuides(state);
      case "guide": return renderGuide(route.id, state);
      case "join": return renderJoin(state);
      case "regions": return renderRegions();
      case "schedule": return renderSchedule(state);
      case "region": return renderRegion(route.id, state);
      case "vendor": return renderVendor(route.id, state);
      case "about": return renderAbout();
      case "contact": return renderContact();
      case "privacy":
      case "terms": return renderPolicy(route.name);
      case "404": return renderNotFound();
      default: return renderHome(state);
    }
  }

  /* 필터 바(지역·검색)를 보여 줄 화면 */
  function hasFilter(route) {
    return ["vendors", "category", "process"].indexOf(route.name) !== -1;
  }

  /* 상단 메뉴 활성 키 */
  function navKey(route) {
    if (route.name === "guide" || route.name === "guides") return "guides";
    if (route.name === "join") return "join";
    if (route.name === "regions" || route.name === "region") return "regions";
    if (route.name === "schedule") return "schedule";
    if (["home", "404", "about", "contact", "privacy", "terms"].indexOf(route.name) !== -1) return "";
    return "vendors";   // 업체 찾기: vendors · category · process
  }

  /* ---------------- 페이지 메타 (제목·설명·구조화 데이터) ---------------- */
  function clip(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  function pageMeta(route) {
    var b = brand();
    var site = window.SITE || {};
    var m = {
      title: b + " — " + (site.tagline || "전국 인테리어 공정별 업체 안내"),
      description: site.description || "",
      type: "website",
      crumbs: null,     // [{label, path}] — BreadcrumbList 용
      guide: null
    };

    if (route.name === "home") {
      m.description = "철거, 목공, 도배, 마루, 타일, 전기, 샷시, 주방, 욕실, 입주청소까지. 전국 17개 시·도에서 공정별 인테리어 업체를 찾고 공정 가이드로 견적 기준을 확인하세요.";
    } else if (route.name === "vendors") {
      m.title = "업체 찾기 — 공정 대분류·세부 공정·지역별 인테리어 업체 | " + b;
      m.description = "전국 17개 시·도, 25개 세부 공정의 인테리어 업체를 지역과 검색어로 찾아보세요. 사전 동의를 받은 업체만 게시합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "업체 찾기", path: "vendors/" }];
    } else if (route.name === "vendor") {
      var vd = findVendor(route.id);
      if (vd) {
        var vp = window.PROCESS_INDEX[vd.processes[0]];
        m.title = vd.name + " — " + (vd.area || regionName(vd.region)) + " " +
          vd.processes.slice(0, 2).map(procName).join("·") + " | " + b;
        m.description = clip(vd.tagline + ". 활동 지역 " + (vd.area || "") + ", 시공 공정 " + vd.processes.map(procName).join(", ") + ".", 155);
        m.crumbs = [{ label: "홈", path: "" }, { label: "업체 찾기", path: "vendors/" },
          { label: vp.name, path: "process/" + vp.id + "/" }, { label: vd.name, path: "vendor/" + vd.id + "/" }];
        // 샘플 업체 상세는 검색 결과에 노출하지 않음 (실제 업체 게시 후 index 로 전환)
        m.robots = "noindex, follow";
      }
    } else if (route.name === "category") {
      var c = findCategory(route.id);
      if (c) {
        m.title = c.name + " 업체 찾기 — " + c.processes.map(function (p) { return p.name.replace(/\(.*\)/, ""); }).slice(0, 3).join("·") + " | " + b;
        m.description = clip(c.summary + " 세부 공정: " + c.processes.map(function (p) { return p.name; }).join(", ") + ".", 155);
        m.crumbs = [{ label: "홈", path: "" }, { label: "업체 찾기", path: "vendors/" }, { label: c.name, path: "category/" + c.id + "/" }];
      }
    } else if (route.name === "process") {
      var p = window.PROCESS_INDEX[route.id];
      if (p) {
        var own = guideForProcess(p.id);
        m.title = p.name + " 업체 찾기 · 지역별 목록 | " + b;
        m.description = clip(p.summary + ". 전국 17개 시·도에서 " + p.name.replace(/\(.*\)/, "") + " 업체를 지역별로 확인하고" +
          (own ? " 비용 기준·체크리스트 가이드도 함께 보세요." : " 견적 전 확인 항목을 살펴보세요."), 155);
        m.crumbs = [
          { label: "홈", path: "" },
          { label: "업체 찾기", path: "vendors/" },
          { label: p.categoryName, path: "category/" + p.categoryId + "/" },
          { label: p.name, path: "process/" + p.id + "/" }
        ];
      }
    } else if (route.name === "guides") {
      m.title = "인테리어 공정 가이드 — 비용 기준·체크리스트·FAQ | " + b;
      m.description = "철거·도배·마루·욕실·전기·샷시·주방·청소 등 공정별 범위, 비용 기준, 계약 전 체크리스트, 주의사항, 자주 묻는 질문을 정리했습니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "공정 가이드", path: "guides/" }];
    } else if (route.name === "guide") {
      var g = findGuide(route.id);
      if (g) {
        m.title = g.title + " | " + b;
        m.description = clip(g.summary, 155);
        m.type = "article";
        m.guide = g;
        m.crumbs = [
          { label: "홈", path: "" },
          { label: "공정 가이드", path: "guides/" },
          { label: procName(g.processId) || g.title, path: "guide/" + g.slug + "/" }
        ];
      }
    } else if (route.name === "join") {
      m.title = "업체 입점 안내 — 무수수료·사전 동의 게시 | " + b;
      m.description = "공정 하나를 전문으로 하는 인테리어 업체를 25개 세부 공정별 목록으로 소개합니다. 등록비·수수료 없이, 업체가 동의한 정보만 게시합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "입점 안내", path: "join/" }];
    } else if (route.name === "regions") {
      m.title = "지역별 인테리어 업체 — 전국 17개 시·도 | " + b;
      m.description = "서울·경기·인천·부산 등 전국 17개 시·도별로 철거·도배·마루·욕실·주방 등 공정별 인테리어 업체와 공사 전 확인할 점을 안내합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "지역별 업체", path: "regions/" }];
    } else if (route.name === "region") {
      var rg = window.REGION_INDEX[route.id];
      if (rg) {
        m.title = rg.name + " 인테리어 업체 찾기 — 공정별 목록·공사 전 체크 | " + b;
        m.description = clip(rg.full + " 인테리어 업체를 철거·도배·마루·타일·욕실·주방 등 25개 공정별로 확인하세요. " +
          ((rg.tips && rg.tips[0]) || ""), 155);
        m.crumbs = [
          { label: "홈", path: "" },
          { label: "지역별 업체", path: "regions/" },
          { label: rg.name, path: "region/" + rg.code + "/" }
        ];
      }
    } else if (route.name === "schedule") {
      m.title = "셀프 인테리어 공정 일정표 — 시작일만 고르면 25개 공정 날짜 자동 계산 | " + b;
      m.description = "공사 시작일을 고르면 철거부터 입주청소까지 25개 공정이 실제 시공 순서대로 권장 기간과 날짜가 채워집니다. 공정을 켜고 끄고 날짜·메모를 고친 뒤 CSV(엑셀)로 받거나 A4로 인쇄하세요.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "공정 일정표", path: "schedule/" }];
    } else if (route.name === "about") {
      m.title = b + " 소개 — 운영 원칙과 가이드 작성 기준";
      m.description = b + "은 인테리어 공정별 정보와 지역별 업체를 안내하는 정보 사이트입니다. 사전 동의 기반·무수수료 게시 원칙과 가이드 작성 기준, 광고 운영 방식을 안내합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "사이트 소개", path: "about/" }];
    } else if (route.name === "contact") {
      m.title = "문의 안내 | " + b;
      m.description = "이용 문의, 가이드 정보 오류 신고, 업체 입점·게시 중단 요청, 개인정보 관련 요청을 받는 연락처와 처리 기준을 안내합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "문의", path: "contact/" }];
    } else if (route.name === "privacy") {
      m.title = "개인정보처리방침 | " + b;
      m.description = b + "의 개인정보 수집·이용, 업체 정보 게시 동의, 보유·파기, 광고 쿠키(Google AdSense) 사용과 거부 방법을 안내합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "개인정보처리방침", path: "privacy/" }];
    } else if (route.name === "terms") {
      m.title = "이용약관 | " + b;
      m.description = b + " 정보 안내 서비스의 성격, 정보의 정확성, 게시 중단, 금지 행위, 광고 게재에 관한 이용 조건입니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "이용약관", path: "terms/" }];
    } else if (route.name === "404") {
      m.title = "페이지를 찾을 수 없습니다 — " + b;
    }
    return m;
  }

  /* 구조화 데이터(JSON-LD) 객체 목록. baseUrl 은 "https://…/selfpick/" 형태 */
  function structuredData(route, baseUrl) {
    var m = pageMeta(route);
    var b = brand();
    var out = [];
    var abs = function (path) { return baseUrl + (path || ""); };

    if (route.name === "home") {
      out.push({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: b,
        alternateName: (window.SITE && window.SITE.brandEn) || undefined,
        url: abs(""),
        description: m.description,
        inLanguage: "ko"
      });
    }

    if (m.crumbs) {
      out.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: m.crumbs.map(function (c, i) {
          return { "@type": "ListItem", position: i + 1, name: c.label, item: abs(c.path) };
        })
      });
    }

    if (m.guide) {
      var g = m.guide;
      out.push({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: clip(g.title, 110),
        description: m.description,
        inLanguage: "ko",
        datePublished: g.published || g.updated,
        dateModified: g.updated,
        mainEntityOfPage: abs("guide/" + g.slug + "/"),
        author: { "@type": "Organization", name: b, url: abs("") },
        publisher: { "@type": "Organization", name: b, url: abs("") },
        articleSection: procName(g.processId)
      });
      if ((g.faq || []).length) {
        out.push({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: g.faq.map(function (f) {
            return { "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } };
          })
        });
      }
    }
    return out;
  }

  /* 정적 페이지로 만들 라우트 전체 (빌드·사이트맵용) */
  function allRoutes() {
    var routes = [{ name: "home" }, { name: "vendors" }, { name: "guides" }, { name: "join" },
      { name: "about" }, { name: "contact" }, { name: "privacy" }, { name: "terms" }, { name: "regions" },
      { name: "schedule" }];
    realRegions().forEach(function (r) { routes.push({ name: "region", id: r.code }); });
    window.CATEGORIES.forEach(function (c) {
      routes.push({ name: "category", id: c.id });
      c.processes.forEach(function (p) { routes.push({ name: "process", id: p.id }); });
    });
    window.GUIDES.forEach(function (g) { routes.push({ name: "guide", id: g.slug }); });
    window.VENDORS.forEach(function (v) { routes.push({ name: "vendor", id: v.id }); });
    return routes;
  }

  /* 예전 해시 주소(#/guide/x 등) → 새 경로. 해당 없으면 null */
  function legacyHashPath(hash) {
    hash = String(hash || "");
    if (!/^#\//.test(hash)) return null;          // #cost 같은 본문 앵커는 건드리지 않음
    var parts = hash.slice(2).split("/").filter(Boolean);
    if (!parts.length) return "";
    switch (parts[0]) {
      case "vendors": case "guides": case "join":
      case "about": case "contact": case "privacy": case "terms": case "regions": case "schedule": return parts[0] + "/";
      case "region":
        return window.REGION_INDEX[parts[1]] && parts[1] !== "all" ? "region/" + parts[1] + "/" : "regions/";
      case "category":
        return findCategory(parts[1]) ? "category/" + parts[1] + "/" : "";
      case "process":
        return window.PROCESS_INDEX[parts[1]] ? "process/" + parts[1] + "/" : "";
      case "guide":
        return findGuide(parts[1]) ? "guide/" + parts[1] + "/" : "guides/";
      default: return "";
    }
  }

  window.SP = {
    setRoot: function (r) { ROOT = r || ""; },
    link: link,
    esc: esc,
    pathOf: pathOf,
    renderRoute: renderRoute,
    regionChipsHTML: regionChipsHTML,
    hasFilter: hasFilter,
    navKey: navKey,
    pageMeta: pageMeta,
    structuredData: structuredData,
    allRoutes: allRoutes,
    legacyHashPath: legacyHashPath,
    JOIN_MAX_PROCESSES: JOIN_MAX_PROCESSES,
    POLICY: { terms: policyFull("terms"), privacy: policyFull("privacy") },
    policyFull: policyFull
  };
})(typeof window !== "undefined" ? window : this);
