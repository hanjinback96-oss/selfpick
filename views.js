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
      default: return "";
    }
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
          '<a class="mini-btn" href="' + link("join/") + '">입점·정보 문의</a>' +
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
        '<a class="premium-cta" href="' + link("join/") + '">배너 자리 입점 문의</a>' +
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
          '<a class="mini-btn" href="' + link("join/") + '">입점 안내 보기</a>' +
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

  /* ---------------- 화면: 홈 ---------------- */
  function renderHome(state) {
    var list = filteredVendors({ name: "home" }, state);
    var premiumCount = list.filter(function (v) { return v.premium; }).length;
    var countLabel = "총 <strong>" + list.length + "</strong>개 업체" +
      (premiumCount ? " (프리미엄 " + premiumCount + " 포함)" : "") + " · 샘플 데이터" +
      (state.region !== "all" ? " · " + esc(regionName(state.region)) : "") +
      (state.q ? ' · 검색 "' + esc(state.q) + '"' : "");

    var catCards = window.CATEGORIES.map(function (c) {
      return (
        '<a class="cat-card" href="' + link("category/" + c.id + "/") + '">' +
          '<span class="cat-icon">' + c.icon + "</span>" +
          "<h3>" + esc(c.name) + "</h3>" +
          "<p>" + esc(c.summary) + "</p>" +
          '<span class="cat-meta">세부 공정 ' + c.processes.length + "개 · 업체 " + categoryVendorCount(c.id) + "곳</span>" +
        "</a>"
      );
    }).join("");

    var procTags = window.CATEGORIES.map(function (c) {
      return c.processes.map(function (p) {
        return '<a class="proc-tag" href="' + link("process/" + p.id + "/") + '">' + esc(p.name) + "</a>";
      }).join("");
    }).join("");

    return (
      '<div class="wrap">' +

        '<section class="hero">' +
          '<span class="eyebrow">전국 17개 시·도 · 6대 분류 25개 공정</span>' +
          "<h1>집수리 업체, <em>공정별로</em> 찾으세요</h1>" +
          '<p class="lead">철거부터 입주청소까지. 원하는 공정과 지역을 고르면 해당 업체 목록이 바로 나옵니다. ' +
            "공정 가이드에서 견적 기준과 확인 항목도 함께 확인하세요.</p>" +
          '<form class="hero-search" id="heroSearch" action="' + link("vendors/") + '" method="get" role="search">' +
            '<input type="search" id="heroInput" name="q" placeholder="예: 욕실, 도배, 부산" value="' + esc(state.q) + '" autocomplete="off" aria-label="업체 검색" />' +
            "<button type=\"submit\">업체 찾기</button>" +
          "</form>" +
          '<div class="hero-stats">' +
            "<div><strong>25</strong>세부 공정</div>" +
            "<div><strong>17</strong>시·도</div>" +
            "<div><strong>" + window.VENDORS.length + "</strong>샘플 업체</div>" +
            "<div><strong>" + window.GUIDES.length + "</strong>공정 가이드</div>" +
          "</div>" +
        "</section>" +

        adSlot(state, "top", "홈 상단") +

        '<section class="section">' +
          '<div class="section-head"><h2>공정 대분류</h2><p>6개 분류 · 25개 세부 공정</p></div>' +
          '<div class="cat-grid">' + catCards + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="section-head"><h2>세부 공정으로 바로 찾기</h2><p>공정 하나를 전문으로 하는 업체를 찾을 때</p></div>' +
          '<div class="proc-tags">' + procTags + "</div>" +
        "</section>" +

        adSlot(state, "listTop", "목록 상단") +

        '<section class="section">' +
          '<div class="section-head">' +
            "<h2>업체 목록</h2>" +
            '<p>지역 <strong>' + esc(state.region === "all" ? "전체" : regionName(state.region)) + "</strong>" +
              (state.q ? ' · 검색 "' + esc(state.q) + '"' : "") + "</p>" +
          "</div>" +
          '<p class="count-line">' + countLabel + "</p>" +
          vendorListHTML(list, { limit: 9 }) +
        "</section>" +

        adSlot(state, "listMiddle", "목록 중간") +

        '<section class="section">' +
          '<div class="section-head">' +
            "<h2>공정 가이드</h2>" +
            '<a class="more" href="' + link("guides/") + '">전체 가이드 보기 ›</a>' +
          "</div>" +
          '<div class="guide-grid">' + window.GUIDES.slice(0, 3).map(guideCard).join("") + "</div>" +
        "</section>" +

        '<section class="section">' +
          '<div class="notice-box">' +
            "<strong>업체를 운영하고 계신가요?</strong>" +
            esc(brand()) + "은 사전 동의를 받은 업체만 게시합니다. 등록비·수수료 없이 소개해 드리고, 언제든 수정·삭제를 요청할 수 있습니다. " +
            '<a href="' + link("join/") + '">입점 안내 보기 ›</a>' +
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
      crumbItems = [{ label: "홈", path: "" }, { label: "업체 전체" }];
      head = '<div class="page-head"><h1>업체 전체 목록</h1>' +
        "<p>지역과 검색어로 걸러 볼 수 있습니다. 모든 업체는 시안용 샘플입니다.</p></div>";
    } else if (proc) {
      crumbItems = [
        { label: "홈", path: "" },
        { label: cat.name, path: "category/" + cat.id + "/" },
        { label: proc.name }
      ];
      head = '<div class="page-head"><h1>' + esc(proc.name) + " 업체</h1>" +
        "<p>" + esc(proc.summary) + "</p></div>";
    } else {
      crumbItems = [{ label: "홈", path: "" }, { label: cat.name }];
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
    var catTags = window.CATEGORIES.map(function (c) {
      return '<a class="proc-tag" href="' + link("category/" + c.id + "/") + '">' + c.icon + " " + esc(c.name) + "</a>";
    }).join("");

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

  /* ---------------- 화면: 입점 안내 ---------------- */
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

  /* ---------------- 404 ---------------- */
  function renderNotFound() {
    return notFound("페이지를 찾을 수 없습니다",
      "주소가 바뀌었거나 삭제된 페이지입니다. 홈에서 공정이나 가이드를 다시 찾아 주세요.", "", "홈으로");
  }

  /* ---------------- 라우트 → 화면 ---------------- */
  function renderRoute(route, state) {
    switch (route.name) {
      case "home": return renderHome(state);
      case "vendors":
      case "category":
      case "process": return renderList(route, state);
      case "guides": return renderGuides(state);
      case "guide": return renderGuide(route.id, state);
      case "join": return renderJoin(state);
      case "404": return renderNotFound();
      default: return renderHome(state);
    }
  }

  /* 필터 바(지역·검색)를 보여 줄 화면 */
  function hasFilter(route) {
    return ["home", "vendors", "category", "process"].indexOf(route.name) !== -1;
  }

  /* 상단 메뉴 활성 키 */
  function navKey(route) {
    if (route.name === "guide" || route.name === "guides") return "guides";
    if (route.name === "join") return "join";
    if (route.name === "404") return "";
    return "home";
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
      m.title = "인테리어 업체 전체 목록 — " + b;
      m.description = "전국 17개 시·도, 25개 세부 공정의 인테리어 업체를 지역과 검색어로 찾아보세요. 사전 동의를 받은 업체만 게시합니다.";
      m.crumbs = [{ label: "홈", path: "" }, { label: "업체 전체", path: "vendors/" }];
    } else if (route.name === "category") {
      var c = findCategory(route.id);
      if (c) {
        m.title = c.name + " 업체 찾기 — " + c.processes.map(function (p) { return p.name.replace(/\(.*\)/, ""); }).slice(0, 3).join("·") + " | " + b;
        m.description = clip(c.summary + " 세부 공정: " + c.processes.map(function (p) { return p.name; }).join(", ") + ".", 155);
        m.crumbs = [{ label: "홈", path: "" }, { label: c.name, path: "category/" + c.id + "/" }];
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
    var routes = [{ name: "home" }, { name: "vendors" }, { name: "guides" }, { name: "join" }];
    window.CATEGORIES.forEach(function (c) {
      routes.push({ name: "category", id: c.id });
      c.processes.forEach(function (p) { routes.push({ name: "process", id: p.id }); });
    });
    window.GUIDES.forEach(function (g) { routes.push({ name: "guide", id: g.slug }); });
    return routes;
  }

  /* 예전 해시 주소(#/guide/x 등) → 새 경로. 해당 없으면 null */
  function legacyHashPath(hash) {
    hash = String(hash || "");
    if (!/^#\//.test(hash)) return null;          // #cost 같은 본문 앵커는 건드리지 않음
    var parts = hash.slice(2).split("/").filter(Boolean);
    if (!parts.length) return "";
    switch (parts[0]) {
      case "vendors": case "guides": case "join": return parts[0] + "/";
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
    legacyHashPath: legacyHashPath
  };
})(typeof window !== "undefined" ? window : this);
