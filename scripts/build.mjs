#!/usr/bin/env node
/* =========================================================
   셀프픽 — 정적 페이지 생성기 (의존성 없음, Node 18+)
   ---------------------------------------------------------
   사용법
     node scripts/build.mjs           페이지·404·sitemap.xml 생성
     node scripts/build.mjs --check   생성물이 최신인지 확인만 (다르면 종료 코드 1)

   하는 일
     1) data/*.js 와 views.js 를 브라우저와 똑같이 불러옵니다.
     2) views.js 의 렌더 함수로 페이지마다 본문 HTML을 미리 그립니다.
     3) scripts/page-template.html 에 제목·설명·canonical·구조화 데이터를 채워
        index.html, vendors/, category/<id>/, process/<id>/, guides/,
        guide/<slug>/, join/ 의 index.html 과 404.html 을 씁니다.
     4) sitemap.xml 을 다시 만듭니다.

   data/*.js · views.js · 템플릿을 고친 뒤에는 반드시 다시 실행하고
   생성된 파일까지 함께 커밋하세요. (GitHub Pages는 커밋된 파일을 그대로 배포)
   ========================================================= */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const GENERATED_NOTE = "자동 생성 파일 — 직접 고치지 말고 scripts/page-template.html · data/*.js · views.js 를 고친 뒤 `node scripts/build.mjs` 실행";

/* ---------- 1. 데이터·렌더러 불러오기 ---------- */
const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["data/site.js", "data/categories.js", "data/banners.js", "data/guides.js", "views.js"]) {
  const code = fs.readFileSync(path.join(ROOT_DIR, f), "utf8");
  vm.runInContext(code, sandbox, { filename: f });
}
const { SITE, SP, GUIDES } = sandbox;

const siteUrl = String(SITE.siteUrl || "").replace(/\/?$/, "/");
if (!/^https?:\/\//.test(siteUrl)) {
  console.error("data/site.js 의 SITE.siteUrl 이 비어 있거나 올바른 주소가 아닙니다.");
  process.exit(1);
}
const basePath = new URL(siteUrl).pathname; // 예: /selfpick/

/* ---------- 2. 데이터 점검 (깨지면 빌드 중단) ---------- */
const problems = [];
const idRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const procIds = Object.keys(sandbox.PROCESS_INDEX);
procIds.forEach((id) => { if (!idRe.test(id)) problems.push(`공정 id 형식 오류: ${id}`); });
// 일정표 실제 시공 순서: 25개 공정이 정확히 한 번씩
{
  const seen = {};
  (sandbox.SCHEDULE_ORDER || []).forEach((ph) => (ph.steps || []).forEach((s) => {
    if (!sandbox.PROCESS_INDEX[s.id]) problems.push(`SCHEDULE_ORDER: 없는 공정 ${s.id}`);
    seen[s.id] = (seen[s.id] || 0) + 1;
  }));
  procIds.forEach((id) => { if (seen[id] !== 1) problems.push(`SCHEDULE_ORDER: 공정 ${id} 가 ${seen[id] || 0}번 들어 있습니다 (정확히 1번)`); });
}
// 일정표 기본 작업일 수: 0(기본 꺼짐) ~ 90 사이 정수
procIds.forEach((id) => {
  const d = sandbox.PROCESS_INDEX[id].days;
  if (!Number.isInteger(d) || d < 0 || d > 90) problems.push(`공정 ${id}: days 는 0~90 정수여야 합니다 (지금 ${d})`);
});
const slugs = new Set();
GUIDES.forEach((g) => {
  if (!idRe.test(g.slug)) problems.push(`가이드 slug 형식 오류: ${g.slug}`);
  if (slugs.has(g.slug)) problems.push(`가이드 slug 중복: ${g.slug}`);
  slugs.add(g.slug);
  if (!sandbox.PROCESS_INDEX[g.processId]) problems.push(`가이드 ${g.slug}: 없는 processId ${g.processId}`);
});
const vendorIds = new Set();
sandbox.VENDORS.forEach((v) => {
  if (!idRe.test(v.id)) problems.push(`업체 id 형식 오류: ${v.id}`);
  if (vendorIds.has(v.id)) problems.push(`업체 id 중복: ${v.id}`);
  vendorIds.add(v.id);
  v.processes.forEach((p) => { if (!sandbox.PROCESS_INDEX[p]) problems.push(`업체 ${v.id}: 없는 공정 ${p}`); });
  if (!sandbox.REGION_INDEX[v.region]) problems.push(`업체 ${v.id}: 없는 지역 ${v.region}`);
  // 데이터 규칙 1: 시안 단계에서는 샘플만
  if (!/샘플/.test(v.name)) problems.push(`업체 ${v.id}: 이름에 '샘플' 표시가 없습니다 (실제 업체는 동의 확인 후에만)`);
  if (["sample", "pending"].indexOf(v.status) === -1) problems.push(`업체 ${v.id}: status 는 sample 또는 pending`);
  (v.gallery || []).forEach((g) => {
    if (!/^images\/[a-z0-9\/._-]+\.(svg|png|jpe?g|webp)$/.test(g.src || "")) problems.push(`업체 ${v.id}: gallery src 는 images/ 아래 파일 경로여야 합니다 (${g.src})`);
    else if (!fs.existsSync(path.join(ROOT_DIR, g.src))) problems.push(`업체 ${v.id}: gallery 파일이 없습니다 (${g.src})`);
  });
  if (v.image !== undefined) {
    if (!/^images\/[a-z0-9\/._-]+\.(svg|png|jpe?g|webp)$/.test(v.image)) problems.push(`업체 ${v.id}: image 는 images/ 아래 파일 경로여야 합니다 (${v.image})`);
    else if (!fs.existsSync(path.join(ROOT_DIR, v.image))) problems.push(`업체 ${v.id}: image 파일이 없습니다 (${v.image})`);
  }
});
// 샘플 갤러리 그림 묶음: 공정마다 1~shots 번 파일이 모두 있어야 함
const SG = sandbox.SAMPLE_GALLERY;
if (SG) procIds.forEach((id) => {
  for (let k = 1; k <= SG.shots; k++) {
    const f = path.join(ROOT_DIR, SG.dir + id + "-" + k + ".svg");
    if (!fs.existsSync(f)) problems.push(`샘플 갤러리 그림이 없습니다: ${SG.dir}${id}-${k}.svg`);
  }
});
if (sandbox.SAMPLE_PHONE !== "010-0000-0000") problems.push("SAMPLE_PHONE 은 010-0000-0000 이어야 합니다");
// 애드센스 설정
const ads = SITE.adsense || {};
const pubId = String(ads.client || "").replace(/^ca-/, "");
if (ads.enabled && !/^ca-pub-\d{10,}$/.test(ads.client || "") ) problems.push("SITE.adsense.enabled 가 true 인데 client 가 실제 게시자 ID(ca-pub-숫자)가 아닙니다");
if (ads.enabled && /^ca-pub-0+$/.test(ads.client || "")) problems.push("SITE.adsense.client 가 예시값(ca-pub-0000…)입니다");
if (problems.length) {
  console.error("데이터 점검 실패:\n  - " + problems.join("\n  - "));
  process.exit(1);
}

// 경고 (빌드는 계속)
const warnings = [];
if (/example\.(com|org|net)$/.test(String(SITE.contactEmail || ""))) warnings.push(`문의 이메일이 예시 주소입니다 (${SITE.contactEmail}) — 심사 전 data/site.js 의 contactEmail 을 실제 주소로 바꾸세요`);
if (/github\.io$/.test(new URL(siteUrl).hostname)) warnings.push("배포 주소가 github.io 입니다 — 애드센스 사이트 등록·ads.txt 는 직접 소유한 도메인 기준이므로 자체 도메인 연결을 권장합니다");
if (!ads.enabled) warnings.push("애드센스 비활성 (SITE.adsense.enabled = false) — 심사 신청 시 true 로 바꾸고 빌드하세요");

/* ---------- 3. 페이지 만들기 ---------- */
const template = fs.readFileSync(path.join(ROOT_DIR, "scripts/page-template.html"), "utf8");
const esc = SP.esc;
const defaultState = { region: "all", q: "", ad: !!SITE.showAdPlaceholders };

function jsonLd(objs) {
  return objs.map((o) =>
    '<script type="application/ld+json">\n' +
    JSON.stringify(o, null, 2).replace(/</g, "\\u003c") +
    "\n</script>"
  ).join("\n");
}

function fill(vars) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (m, key) => {
    if (!(key in vars)) throw new Error(`템플릿 자리표시자 값 없음: ${key}`);
    return vars[key];
  });
}

function buildPage(route, opts = {}) {
  const relPath = opts.is404 ? "" : SP.pathOf(route);
  const depth = relPath.split("/").filter(Boolean).length;
  const root = opts.is404 ? basePath : "../".repeat(depth);
  SP.setRoot(root);

  const meta = SP.pageMeta(route);
  const nav = SP.navKey(route);
  const active = ' class="is-active" aria-current="page"';
  const hasFilter = SP.hasFilter(route);

  return fill({
    GENERATED_NOTE,
    TITLE: esc(meta.title),
    DESCRIPTION: esc(meta.description),
    ROBOTS: opts.is404 ? "noindex, follow" : (meta.robots || "index, follow"),
    CANONICAL: esc(siteUrl + relPath),
    OG_TYPE: meta.type,
    BRAND: esc(SITE.brand),
    TAGLINE: esc(SITE.tagline),
    UPDATED_AT: esc(SITE.updatedAt),
    JSONLD: opts.is404 ? "" : jsonLd(SP.structuredData(route, siteUrl)),
    ROUTE: route.name,
    ROUTE_ID: esc(route.id || ""),
    ROOT: root,
    HOME: SP.link(""),
    NAV_VENDORS: nav === "vendors" ? active : "",
    NAV_REGIONS: nav === "regions" ? active : "",
    NAV_SCHEDULE: nav === "schedule" ? active : "",
    NAV_GUIDES: nav === "guides" ? active : "",
    NAV_JOIN: nav === "join" ? active : "",
    FILTER_HIDDEN: hasFilter ? "" : " hidden",
    REGION_CHIPS: hasFilter ? SP.regionChipsHTML(route, defaultState) : "",
    APP: SP.renderRoute(route, defaultState),
    ADSENSE_HEAD: ads.enabled
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ads.client)}" crossorigin="anonymous"></script>`
      : "",
    AD_TOGGLE: SITE.showAdPlaceholders
      ? '      <button type="button" class="ghost-btn" id="adToggle" aria-pressed="true">광고 자리 숨기기</button>\n'
      : "",
    CONTACT_EMAIL: esc(SITE.contactEmail || "")
  });
}

const outputs = new Map(); // 상대 경로 → 내용
const routes = SP.allRoutes();
for (const r of routes) outputs.set(SP.pathOf(r) + "index.html", buildPage(r));
outputs.set("404.html", buildPage({ name: "404" }, { is404: true }));

/* ---------- 4. sitemap.xml ---------- */
const PRIORITY = { home: "1.0", guides: "0.8", guide: "0.8", category: "0.7", process: "0.7", vendors: "0.6", join: "0.4", regions: "0.6", region: "0.6", schedule: "0.7", about: "0.4", contact: "0.3", privacy: "0.2", terms: "0.2" };
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  "<!-- 자동 생성 — node scripts/build.mjs (주소는 data/site.js 의 SITE.siteUrl 기준) -->\n" +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  routes.filter((r) => SP.pageMeta(r).robots !== "noindex, follow").map((r) => {
    const g = r.name === "guide" ? GUIDES.find((x) => x.slug === r.id) : null;
    const lastmod = (g && g.updated) || SITE.updatedAt;
    return `  <url><loc>${esc(siteUrl + SP.pathOf(r))}</loc><lastmod>${lastmod}</lastmod><priority>${PRIORITY[r.name] || "0.5"}</priority></url>`;
  }).join("\n") +
  "\n</urlset>\n";
outputs.set("sitemap.xml", sitemap);

/* ---------- 4-1. ads.txt (애드센스 활성 시에만) ---------- */
const ADS_TXT_MARK = "# 자동 생성 — node scripts/build.mjs (data/site.js 의 SITE.adsense.client 기준)";
if (ads.enabled) outputs.set("ads.txt", `${ADS_TXT_MARK}\ngoogle.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);

/* ---------- 5. 더 이상 없는 페이지(이름이 바뀐 slug 등) 찾기 ---------- */
const stale = [];
for (const dir of ["category", "process", "guide", "vendor"]) {
  const abs = path.join(ROOT_DIR, dir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs)) {
    const rel = `${dir}/${name}/index.html`;
    if (outputs.has(rel)) continue;
    const file = path.join(ROOT_DIR, rel);
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8").includes("자동 생성 파일")) stale.push(`${dir}/${name}`);
  }
}
const staleFiles = [];
const adsTxt = path.join(ROOT_DIR, "ads.txt");
if (!ads.enabled && fs.existsSync(adsTxt) && fs.readFileSync(adsTxt, "utf8").startsWith(ADS_TXT_MARK)) staleFiles.push("ads.txt");

/* ---------- 6. 쓰기 또는 확인 ---------- */
let changed = 0;
const changedList = [];
for (const [rel, content] of outputs) {
  const file = path.join(ROOT_DIR, rel);
  const prev = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (prev === content) continue;
  changed++;
  changedList.push(rel);
  if (!CHECK) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
}
if (!CHECK) {
  for (const d of stale) fs.rmSync(path.join(ROOT_DIR, d), { recursive: true });
  for (const f of staleFiles) fs.rmSync(path.join(ROOT_DIR, f));
}

if (CHECK) {
  if (changed || stale.length || staleFiles.length) {
    console.error(`생성물이 최신이 아닙니다. \`node scripts/build.mjs\` 를 실행하세요.`);
    changedList.forEach((f) => console.error("  변경: " + f));
    stale.forEach((d) => console.error("  삭제 대상: " + d + "/"));
    staleFiles.forEach((f) => console.error("  삭제 대상: " + f));
    process.exit(1);
  }
  console.log(`최신 상태입니다 (${outputs.size}개 파일).`);
} else {
  console.log(`페이지 ${routes.length}개 + 404.html + sitemap.xml 생성 — 변경 ${changed}개` +
    (stale.length ? `, 삭제 ${stale.length}개 (${stale.join(", ")})` : ""));
}
warnings.forEach((w) => console.warn("⚠ " + w));
