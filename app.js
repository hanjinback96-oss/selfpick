/* =========================================================
   공정모아 — 화면 동작
   ---------------------------------------------------------
   · 해시 라우팅: #/  #/vendors  #/category/<id>  #/process/<id>
                  #/guides  #/guide/<slug>  #/join
   · 데이터는 data/*.js 의 전역 변수(SITE, REGIONS, CATEGORIES,
     VENDORS, GUIDES …)를 그대로 읽습니다. 빌드 도구 없음.
   ========================================================= */
(function () {
  "use strict";

  /* ---------------- 상태 ---------------- */
  var state = {
    region: "all",       // REGIONS code
    q: "",               // 검색어
    process: "all",      // 세부 공정 id (라우트에서 결정)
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

  /* ---------------- 유틸 ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function regionName(code) {
    var r = window.REGION_INDEX[code];
    return r ? r.name : "";
  }

  function procName(id) {
    var p = window.PROCESS_INDEX[id];
    return p ? p.name : "";
  }

  function catOf(processId) {
    var p = window.PROCESS_INDEX[processId];
    return p ? window.CATEGORIES.filter(function (c) { return c.id === p.categoryId; })[0] : null;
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

  /* ---------------- 라우트 ---------------- */
  function parseRoute() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (!parts.length) return { name: "home" };
    switch (parts[0]) {
      case "category": return { name: "category", id: parts[1] };
      case "process": return { name: "process", id: parts[1] };
      case "guides": return { name: "guides" };
      case "guide": return { name: "guide", slug: parts[1] };
      case "join": return { name: "join" };
      case "vendors": return { name: "vendors" };
      default: return { name: "home" };
    }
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

  function filteredVendors(route) {
    var scope = currentScope(route);
    return window.VENDORS.filter(function (v) {
      if (state.region !== "all" && v.region !== state.region) return false;
      if (!inScope(v, scope)) return false;
      if (!inQuery(v, state.q)) return false;
      return true;
    });
  }

  /* ---------------- 공통 컴포넌트 ---------------- */
  var AD_META = {
    top: "728×90 (PC) · 320×100 (모바일)",
    listTop: "728×90 · 목록 상단",
    listMiddle: "336×280 · 목록 중간",
    guideBottom: "970×250 · 가이드 본문 하단",
    sidebar: "300×250 · 사이드"
  };

  function adSlot(kind, note) {
    return (
      '<div class="ad-slot" data-ad="' + kind + '"' + (state.ad ? "" : " hidden") + ">" +
      '<div class="ad-title">애드센스 광고 영역 · ' + esc(note || kind) + "</div>" +
      '<div class="ad-meta">' + esc(AD_META[kind] || "") + " · 승인 후 실제 광고가 게재됩니다</div>" +
      "</div>"
    );
  }

  function vendorCard(v) {
    var cat = catOf(v.processes[0]);
    var statusTag = v.status === "pending"
      ? '<span class="tag status-pending">입점 대기</span>'
      : '<span class="tag status-sample">[샘플]</span>';
    var procTags = v.processes.slice(0, 2).map(function (p) {
      return '<span class="tag proc">' + esc(procName(p)) + "</span>";
    }).join("");
    if (v.processes.length > 2) {
      procTags += '<span class="tag proc">+' + (v.processes.length - 2) + "</span>";
    }

    return (
      '<article class="vendor-card">' +
        '<div class="vendor-thumb">' + (cat ? cat.icon : "🏠") + " 이미지 영역 (샘플)</div>" +
        '<div class="vendor-top">' +
          "<h3 class=\"vendor-name\">" + esc(v.name) + "</h3>" + statusTag +
        "</div>" +
        '<div class="tag-row">' +
          '<span class="tag region">' + esc(v.area || regionName(v.region)) + "</span>" + procTags +
        "</div>" +
        '<p class="vendor-tagline">' + esc(v.tagline) + "</p>" +
        '<div class="vendor-foot">' +
          '<span class="phone">' + esc(window.SAMPLE_PHONE) + "</span>" +
          '<button type="button" class="mini-btn" data-goto="#/join">입점·정보 문의</button>' +
        "</div>" +
      "</article>"
    );
  }

  function premiumCard(v) {
    return (
      '<div class="premium-card">' +
        '<span class="premium-badge">프리미엄</span>' +
        '<div class="premium-body">' +
          "<strong>" + esc(v.name) + " <small style=\"font-weight:600;opacity:.7\">[샘플]</small></strong>" +
          "<span>" + esc(v.tagline) + "</span>" +
          '<div class="premium-tags">' + v.processes.map(function (p) {
            return "<i>" + esc(procName(p)) + "</i>";
          }).join("") + "<i>" + esc(v.area) + "</i></div>" +
        "</div>" +
        '<a class="premium-cta" href="#/join">배너 자리 입점 문의</a>' +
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
          '<button type="button" class="mini-btn" data-goto="#/join">입점 안내 보기</button>' +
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
        '<button type="button" class="ghost-btn" data-goto="#/vendors">업체 ' +
        (normal.length - shown.length) + "개 더 보기</button></div>";
    }
    return html;
  }

  function guideCard(g) {
    var cat = window.CATEGORIES.filter(function (c) { return c.id === g.categoryId; })[0];
    return (
      '<a class="guide-card" href="#/guide/' + esc(g.slug) + '">' +
        '<span class="g-emoji">' + esc(g.thumbnailEmoji || "📘") + "</span>" +
        "<h3>" + esc(g.title) + "</h3>" +
        "<p>" + esc(g.summary) + "</p>" +
        '<div class="g-meta">' + esc(cat ? cat.name : "") + " · " + esc(procName(g.processId)) +
          " · 읽는 시간 " + esc(g.readMinutes) + "분</div>" +
      "</a>"
    );
  }

  function crumbs(items) {
    return '<nav class="crumbs" aria-label="위치">' +
      items.map(function (it, i) {
        var sep = i ? "<span>›</span>" : "";
        return sep + (it.href ? '<a href="' + esc(it.href) + '">' + esc(it.label) + "</a>" : esc(it.label));
      }).join("") + "</nav>";
  }

  /* ---------------- 화면: 홈 ---------------- */
  function renderHome() {
    var list = filteredVendors({ name: "home" });
    var premiumCount = list.filter(function (v) { return v.premium; }).length;
    var countLabel = "총 <strong>" + list.length + "</strong>개 업체" +
      (premiumCount ? " (프리미엄 " + premiumCount + " 포함)" : "") + " · 샘플 데이터" +
      (state.region !== "all" ? " · " + esc(regionName(state.region)) : "") +
      (state.q ? ' · 검색 "' + esc(state.q) + '"' : "");

    var catCards = window.CATEGORIES.map(function (c) {
      return (
        '<a class="cat-card" href="#/category/' + esc(c.id) + '">' +
          '<span class="cat-icon">' + c.icon + "</span>" +
          "<h3>" + esc(c.name) + "</h3>" +
          "<p>" + esc(c.summary) + "</p>" +
          '<span class="cat-meta">세부 공정 ' + c.processes.length + "개 · 업체 " + categoryVendorCount(c.id) + "곳</span>" +
        "</a>"
      );
    }).join("");

    var procTags = window.CATEGORIES.map(function (c) {
      return c.processes.map(function (p) {
        return '<a class="proc-tag" href="#/process/' + esc(p.id) + '">' + esc(p.name) + "</a>";
      }).join("");
    }).join("");

    return (
      '<div class="wrap">' +

        '<section class="hero">' +
          '<span class="eyebrow">전국 17개 시·도 · 6대 분류 25개 공정</span>' +
          "<h1>집수리 업체, <em>공정별로</em> 찾으세요</h1>" +
          '<p class="lead">철거부터 입주청소까지. 원하는 공정과 지역을 고르면 해당 업체 목록이 바로 나옵니다. ' +
            "공정 가이드에서 견적 기준과 확인 항목도 함께 확인하세요.</p>" +
          '<form class="hero-search" id="heroSearch">' +
            '<input type="search" id="heroInput" placeholder="예: 욕실, 도배, 부산" value="' + esc(state.q) + '" autocomplete="off" aria-label="업체 검색" />' +
            "<button type=\"submit\">업체 찾기</button>" +
          "</form>" +
          '<div class="hero-stats">' +
            "<div><strong>25</strong>세부 공정</div>" +
            "<div><strong>17</strong>시·도</div>" +
            "<div><strong>" + window.VENDORS.length + "</strong>샘플 업체</div>" +
            "<div><strong>" + window.GUIDES.length + "</strong>공정 가이드</div>" +
          "</div>" +
        "</section>" +

        adSlot("top", "홈 상단") +

        '<section class="section">' +
          '<div class="section-head"><h2>공정 대분류</h2><p>6개 분류 · 25개 세부 공정</p></div>' +
          '<div class="cat-grid">' + catCards + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>세부 공정으로 바로 찾기</h2><p>공정 하나를 전문으로 하는 업체를 찾을 때</p></div>' +
          '<div class="proc-tags">' + procTags + "</div>" +
        "</section>" +

        adSlot("listTop", "목록 상단") +

        '<section class="section">' +
          '<div class="section-head">' +
            "<h2>업체 목록</h2>" +
            '<p>지역 <strong>' + esc(state.region === "all" ? "전체" : regionName(state.region)) + "</strong>" +
              (state.q ? ' · 검색 "' + esc(state.q) + '"' : "") + "</p>" +
          "</div>" +
          '<p class="count-line">' + countLabel + "</p>" +
          vendorListHTML(list, { limit: 9 }) +
        "</section>" +

        adSlot("listMiddle", "목록 중간") +

        '<section class="section">' +
          '<div class="section-head">' +
            "<h2>공정 가이드</h2>" +
            '<a class="more" href="#/guides">전체 가이드 보기 ›</a>' +
          "</div>" +
          '<div class="guide-grid">' + window.GUIDES.slice(0, 3).map(guideCard).join("") + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="notice-box">' +
            "<strong>업체를 운영하고 계신가요?</strong>" +
            "공정모아는 사전 동의를 받은 업체만 게시합니다. 등록비·수수료 없이 소개해 드리고, 언제든 수정·삭제를 요청할 수 있습니다. " +
            '<a href="#/join">입점 안내 보기 ›</a>' +
          "</div>" +
        "</section>" +

      "</div>"
    );
  }

  /* ---------------- 화면: 목록(전체/대분류/세부공정) ---------------- */
  function renderList(route) {
    var cat = null;
    var proc = null;

    if (route.name === "category") cat = window.CATEGORIES.filter(function (c) { return c.id === route.id; })[0];
    if (route.name === "process") {
      proc = window.PROCESS_INDEX[route.id];
      if (proc) cat = window.CATEGORIES.filter(function (c) { return c.id === proc.categoryId; })[0];
    }

    if ((route.name === "category" && !cat) || (route.name === "process" && !proc)) {
      return (
        '<div class="wrap"><div class="empty-state"><strong>페이지를 찾을 수 없습니다</strong>' +
        '<p>주소가 올바른지 확인해 주세요.</p>' +
        '<button type="button" class="mini-btn" data-goto="#/">홈으로</button></div></div>'
      );
    }

    var list = filteredVendors(route);
    var premiumCount = list.filter(function (v) { return v.premium; }).length;
    var countLabel = "총 <strong>" + list.length + "</strong>개 업체" +
      (premiumCount ? " (프리미엄 " + premiumCount + " 포함)" : "") + " · 샘플 데이터" +
      (state.region !== "all" ? " · " + esc(regionName(state.region)) : "") +
      (state.q ? ' · 검색 "' + esc(state.q) + '"' : "");

    var head, crumbItems, procChips;
    if (route.name === "vendors") {
      crumbItems = [{ label: "홈", href: "#/" }, { label: "업체 전체" }];
      head = '<div class="page-head"><h1>업체 전체 목록</h1>' +
        "<p>지역과 검색어로 걸러 볼 수 있습니다. 모든 업체는 시안용 샘플입니다.</p></div>";
    } else if (proc) {
      crumbItems = [
        { label: "홈", href: "#/" },
        { label: cat.name, href: "#/category/" + cat.id },
        { label: proc.name }
      ];
      head = '<div class="page-head"><h1>' + esc(proc.name) + " 업체</h1>" +
        "<p>" + esc(proc.summary) + "</p></div>";
    } else {
      crumbItems = [{ label: "홈", href: "#/" }, { label: cat.name }];
      head = '<div class="page-head"><h1>' + esc(cat.name) + " 업체</h1>" +
        "<p>" + esc(cat.summary) + "</p></div>";
    }

    // 세부 공정 칩 (대분류·세부공정 화면에서 모두 노출)
    if (cat) {
      procChips = '<div class="proc-tags" style="margin:0 0 18px">' +
        '<a class="proc-tag' + (proc ? "" : " is-active") + '" href="#/category/' + esc(cat.id) + '">전체</a>' +
        cat.processes.map(function (p) {
          return '<a class="proc-tag' + (proc && proc.id === p.id ? " is-active" : "") +
            '" href="#/process/' + esc(p.id) + '">' + esc(p.name) + "</a>";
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
        '<a class="more" href="#/guides">전체 보기 ›</a></div>' +
        '<div class="guide-grid">' + relatedGuides.map(guideCard).join("") + "</div></section>";
    }

    var procGuide = proc ? guideForProcess(proc.id) : null;
    var directGuide = "";
    if (procGuide) {
      directGuide = '<div class="notice-box" style="margin-bottom:22px">' +
        "<strong>" + esc(proc.name) + " 견적 기준이 궁금하다면</strong>" +
        "범위·비용·확인 항목을 정리한 가이드를 먼저 읽어 보세요. " +
        '<a href="#/guide/' + esc(procGuide.slug) + '">' + esc(procGuide.title) + " ›</a></div>";
    }

    return (
      '<div class="wrap">' +
        crumbs(crumbItems) + head + directGuide + procChips +
        adSlot("listTop", "목록 상단") +
        '<p class="count-line">' + countLabel + "</p>" +
        vendorListHTML(list) +
        adSlot("listMiddle", "목록 중간") +
        guideBlock +
      "</div>"
    );
  }

  /* ---------------- 화면: 가이드 목록 ---------------- */
  function renderGuides() {
    var catTags = window.CATEGORIES.map(function (c) {
      return '<a class="proc-tag" href="#/category/' + esc(c.id) + '">' + c.icon + " " + esc(c.name) + "</a>";
    }).join("");

    var cards = window.GUIDES.slice().sort(function (a, b) {
      var ai = window.CATEGORIES.findIndex(function (c) { return c.id === a.categoryId; });
      var bi = window.CATEGORIES.findIndex(function (c) { return c.id === b.categoryId; });
      return ai - bi;
    }).map(guideCard).join("");

    return (
      '<div class="wrap">' +
        crumbs([{ label: "홈", href: "#/" }, { label: "공정 가이드" }]) +
        '<div class="page-head"><h1>공정 가이드</h1>' +
        "<p>공정별 범위·비용 기준·현장 확인 항목을 정리했습니다. 견적을 받기 전에 읽어 두면 비교가 쉬워집니다.</p></div>" +
        adSlot("top", "가이드 목록 상단") +
        '<section class="section">' +
          '<div class="section-head"><h2>대분류로 업체 보기</h2><p>가이드를 읽은 뒤 해당 공정 업체를 확인하세요</p></div>' +
          '<div class="proc-tags">' + catTags + "</div>" +
        "</section>" +
        '<section class="section">' +
          '<div class="section-head"><h2>전체 가이드</h2><p>' + window.GUIDES.length + "편</p></div>" +
          '<div class="guide-grid">' + cards + "</div>" +
        "</section>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 가이드 상세 ---------------- */
  function renderGuide(slug) {
    var g = window.GUIDES.filter(function (x) { return x.slug === slug; })[0];
    if (!g) {
      return (
        '<div class="wrap"><div class="empty-state"><strong>글을 찾을 수 없습니다</strong>' +
        '<p>주소가 바뀌었거나 삭제된 글입니다.</p>' +
        '<button type="button" class="mini-btn" data-goto="#/guides">가이드 목록으로</button></div></div>'
      );
    }

    var cat = window.CATEGORIES.filter(function (c) { return c.id === g.categoryId; })[0];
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
          '<div style="margin-top:14px"><button type="button" class="ghost-btn" data-goto="#/process/' +
            esc(g.processId) + '">' + esc(proc ? proc.name : "전체") + " 업체 전체 보기 ›</button></div>" +
        "</div>"
      : "";

    var moreGuides = window.GUIDES.filter(function (x) { return x.slug !== g.slug; }).slice(0, 3);

    return (
      '<div class="wrap">' +
        crumbs([
          { label: "홈", href: "#/" },
          { label: "공정 가이드", href: "#/guides" },
          { label: proc ? proc.name : g.title }
        ]) +
        '<article class="article">' +
          '<header class="article-head">' +
            '<span class="eyebrow">' + esc(cat ? cat.name : "공정 가이드") + "</span>" +
            "<h1>" + esc(g.title) + "</h1>" +
            '<div class="article-meta">' +
              "<span>공정: " + esc(proc ? proc.name : "-") + "</span>" +
              "<span>읽는 시간 " + esc(g.readMinutes) + "분</span>" +
              "<span>최종 수정 " + esc(g.updated) + "</span>" +
            "</div>" +
          "</header>" +
          '<div class="article-body">' +
            intro + sections + costTable +
            adSlot("guideBottom", "가이드 본문 중간") +
            checklist + cautions + faq +
            relatedHTML +
            adSlot("guideBottom", "가이드 본문 하단") +
          "</div>" +
        "</article>" +
        '<section class="section" style="margin-top:26px">' +
          '<div class="section-head"><h2>다른 공정 가이드</h2><a class="more" href="#/guides">전체 보기 ›</a></div>' +
          '<div class="guide-grid">' + moreGuides.map(guideCard).join("") + "</div>" +
        "</section>" +
      "</div>"
    );
  }

  /* ---------------- 화면: 입점 안내 ---------------- */
  function renderJoin() {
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
        crumbs([{ label: "홈", href: "#/" }, { label: "입점 안내" }]) +

        '<section class="join-hero">' +
          "<h1>공정모아 입점 안내</h1>" +
          "<p>공정 하나를 전문으로 하는 업체가 지역 이용자에게 정확히 닿도록, 25개 세부 공정별 목록으로 소개합니다. " +
            "게시되는 모든 정보는 업체가 직접 확인하고 동의한 내용만 올라갑니다.</p>" +
        "</section>" +

        '<div class="benefit-grid">' + benefits + "</div>" +

        '<section class="section">' +
          '<div class="section-head"><h2>업체에 보낼 제안 문구</h2><p>그대로 복사해 문자·메일로 보낼 수 있습니다</p></div>' +
          '<div class="proposal-box">' +
            "<header><h2>제안 문구 (수정 가능)</h2>" +
              '<button type="button" class="copy-btn" id="copyProposal">문구 복사</button>' +
            "</header>" +
            '<textarea class="proposal-text" id="proposalText" spellcheck="false">' + esc(window.JOIN_PROPOSAL) + "</textarea>" +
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

        adSlot("sidebar", "입점 안내 하단") +
      "</div>"
    );
  }

  /* ---------------- 약관·정책 ---------------- */
  var POLICY = {
    terms: {
      title: "이용약관",
      body:
        "<h3>제1조 (목적)</h3><p>본 약관은 공정모아(이하 '사이트')가 제공하는 인테리어 공정별 업체 정보 안내 서비스의 이용 조건과 절차를 정하는 것을 목적으로 합니다.</p>" +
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

  /* ---------------- 필터 바 렌더 ---------------- */
  function renderFilterBar(route) {
    var show = ["home", "vendors", "category", "process"].indexOf(route.name) !== -1;
    $filterBar.hidden = !show;
    if (!show) return;

    var scope = currentScope(route);
    var chips = window.REGIONS.map(function (r) {
      var count = window.VENDORS.filter(function (v) {
        if (r.code !== "all" && v.region !== r.code) return false;
        return inScope(v, scope) && inQuery(v, state.q);
      }).length;
      return '<button type="button" class="chip' + (state.region === r.code ? " is-active" : "") +
        '" data-region="' + esc(r.code) + '">' + esc(r.name) +
        '<span class="chip-count">' + count + "</span></button>";
    }).join("");
    $regionChips.innerHTML = chips;

    if ($search.value !== state.q) $search.value = state.q;
  }

  /* ---------------- 라우터 ---------------- */
  var TITLES = {
    home: "공정모아 — 전국 인테리어 공정별 업체 안내",
    vendors: "업체 전체 목록 — 공정모아",
    guides: "공정 가이드 — 공정모아",
    join: "입점 안내 — 공정모아"
  };

  function render() {
    var route = parseRoute();
    state.process = route.name === "process" ? route.id : "all";

    var html = "";
    switch (route.name) {
      case "home": html = renderHome(); break;
      case "vendors":
      case "category":
      case "process": html = renderList(route); break;
      case "guides": html = renderGuides(); break;
      case "guide": html = renderGuide(route.slug); break;
      case "join": html = renderJoin(); break;
      default: html = renderHome();
    }
    $app.innerHTML = html;

    renderFilterBar(route);

    // 문서 제목
    var title = TITLES[route.name];
    if (route.name === "guide") {
      var g = window.GUIDES.filter(function (x) { return x.slug === route.slug; })[0];
      title = g ? g.title + " — 공정모아" : "공정 가이드 — 공정모아";
    }
    if (route.name === "category") {
      var c = window.CATEGORIES.filter(function (x) { return x.id === route.id; })[0];
      title = c ? c.name + " 업체 — 공정모아" : "공정모아";
    }
    if (route.name === "process") {
      var p = window.PROCESS_INDEX[route.id];
      title = p ? p.name + " 업체 — 공정모아" : "공정모아";
    }
    document.title = title || "공정모아";

    // 활성 메뉴
    var navKey = route.name === "guide" || route.name === "guides" ? "guides"
      : route.name === "join" ? "join" : "home";
    document.querySelectorAll(".main-nav a[data-nav]").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-nav") === navKey);
    });
  }

  /* ---------------- 이벤트 ---------------- */
  function applyAdVisibility() {
    document.querySelectorAll("[data-ad]").forEach(function (el) {
      el.hidden = !state.ad;
    });
    $adToggle.setAttribute("aria-pressed", state.ad ? "true" : "false");
    $adToggle.textContent = state.ad ? "광고 자리 숨기기" : "광고 자리 보기";
  }

  window.addEventListener("hashchange", function () {
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  document.addEventListener("click", function (e) {
    var t = e.target;

    // 지역 칩
    var regionBtn = t.closest("[data-region]");
    if (regionBtn) {
      state.region = regionBtn.getAttribute("data-region");
      render();
      return;
    }

    // 내부 이동 버튼
    var goto = t.closest("[data-goto]");
    if (goto) {
      location.hash = goto.getAttribute("data-goto");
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
      var el = document.getElementById("searchInput");
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }, 260);
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    state.region = "all";
    state.q = "";
    render();
  });

  // 히어로 검색 (폼 제출)
  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "heroSearch") {
      e.preventDefault();
      var input = document.getElementById("heroInput");
      state.q = (input.value || "").trim();
      if (location.hash !== "#/vendors") location.hash = "#/vendors";
      else render();
    }
  });

  /* ---------------- 시작 ---------------- */
  function syncHeaderHeight() {
    var h = document.querySelector(".site-header").offsetHeight;
    document.documentElement.style.setProperty("--header-h", h + "px");
  }

  function boot() {
    if (window.SITE) {
      var bn = document.getElementById("brandName");
      var bt = document.getElementById("brandTagline");
      if (bn) bn.textContent = window.SITE.brand;
      if (bt) bt.textContent = window.SITE.tagline;
      var up = document.getElementById("updatedAt");
      if (up) up.textContent = window.SITE.updatedAt;
    }
    render();
    applyAdVisibility();
    syncHeaderHeight();
  }

  window.addEventListener("resize", syncHeaderHeight);
  window.addEventListener("load", syncHeaderHeight);

  boot();
})();
