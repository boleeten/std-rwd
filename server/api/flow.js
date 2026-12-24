// [미리보기 전용] 관리자 "페이지·링크 > 연결도 보기 > 저장" 서버 (Vercel Function)
// - 박스 위치, 플로우, 레이아웃, 특화매장, 자유 링크를 common-claude/flow.json 에 저장한다. main 과 gh-pages 를 함께 올린다
// - 정해진 항목만 새로 만들어 저장한다(모르는 항목은 버림). 화면에 실제로 쓰이는 것은 로고·모바일 홈 버튼이 가는 메인과, 메인의 배너를 고른 자유 링크(sel)다. 자유 링크는 외부 주소로도 갈 수 있다
// - 암호를 묻지 않는다 (GNB 메뉴 저장과 같은 방식). 관리자 주소를 아는 누구나 바꿀 수 있다. 우리 화면에서 보낸 요청만 받지만 이것은 암호를 대신하지 못한다
import { cors, json, ALLOWED_ORIGINS } from "../lib/http.js";
import { gh, readFile, commitFiles, githubError, BRANCH, FLOW_PATH, FLOW_PREFIX } from "../lib/github.js";

// 지울 수 없는 박스 { id: 유형 }. 나머지는 관리자에서 추가한 메인뿐이다 (admin_flow.js 와 같은 값)
const FIXED = {
  gnb: "gnb", main: "main", main2: "main", cate1: "cate1", cate2: "cate2", cate3: "cate3", search: "search", store: "store",
  plan: "plan", planstore: "planstore", brand: "brand", pdp: "pdp", cart: "cart", order: "order", mypage: "mypage", login: "login",
  signup: "signup", withdraw: "withdraw", cs: "cs",
};
const ADDED = ["signup", "withdraw", "cs"];       // 나중에 생긴 박스 : 새로고침하지 않은 관리자에서는 빠져 있을 수 있다
const LAYT = ["pdp", "cart", "order", "mypage", "login"];
const PICKS = ["gnb.logo", "gnb.mhome"];          // 직접 고르는 연결 : 둘 다 메인으로만 간다
const LIMIT = { nodes: 60, flows: 100, layouts: 20, stores: 300, free: 500, size: 400000 };
// 배너 자리 : 코너(data-anchor) 아래 몇 번째 자식을 따라가는 모양만 받는다 (link.js 와 같은 모양)
const SEL_RE = /^\[data-anchor="module_\d+"\](?: > [a-z][a-z0-9]*:nth-child\(\d{1,3}\)){1,30}$/;
class Bad extends Error {}
const bad = (m) => { throw new Bad(m); };
const BROKEN = "보낸 내용을 읽을 수 없습니다.";

function text(v, max, what, empty) {
  if (typeof v !== "string") bad(BROKEN);
  const s = v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!s && !empty) bad(`${what}이(가) 비어 있습니다.`);
  if ([...s].length > max) bad(`${what}은(는) ${max}자까지 넣을 수 있습니다.`);
  return s;
}
const id = (v) => (typeof v === "string" && /^[a-z0-9_-]{1,24}$/i.test(v) ? v : bad(BROKEN));
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : bad(BROKEN));
const bool = (v) => (typeof v === "boolean" ? v : bad(BROKEN));
function list(v, max, what) {
  if (!Array.isArray(v) || v.some((x) => !x || typeof x !== "object")) bad(BROKEN);
  if (v.length > max) bad(`${what}은(는) ${max}개까지 저장할 수 있습니다.`);
  return v;
}
function unique(arr, key, what) {
  if (new Set(arr.map((x) => x[key])).size !== arr.length) bad(`${what}이(가) 겹칩니다.`);
  return arr;
}

function read(body) {
  if (!body || typeof body !== "object") bad(BROKEN);
  const nodes = unique(list(body.nodes, LIMIT.nodes, "페이지").map((n) => {
    const type = Object.hasOwn(FIXED, n.id) ? FIXED[n.id] : "main";
    if (n.type !== type) bad(BROKEN);
    return { id: id(n.id), type, name: text(n.name, 30, "페이지 이름"), x: int(n.x, 20000), y: int(n.y, 50000) };
  }), "id", "페이지");
  if (Object.keys(FIXED).some((k) => !ADDED.includes(k) && !nodes.some((n) => n.id === k))) bad(BROKEN);
  const isMain = (v) => nodes.some((n) => n.id === v && n.type === "main");

  const layouts = {};
  for (const t of LAYT) {
    const l = body.layouts?.[t];
    if (!Array.isArray(l) || !l.length || l.length > LIMIT.layouts) bad(BROKEN);
    layouts[t] = l.map((k) => text(k, 10, "레이아웃 이름"));
    if (new Set(layouts[t]).size !== l.length) bad("레이아웃 이름이 겹칩니다.");
  }

  const stores = list(body.stores, LIMIT.stores, "특화매장").map((s) => {
    if (!/^store_\d{4,6}$/.test(s.sid)) bad(BROKEN);
    if (typeof s.slug !== "string" || s.slug.length > 40 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug)) bad("매장 링크값은 영문 소문자, 숫자, -만 쓸 수 있습니다.");
    const base = s.id === "best" || s.id === "new";
    return { id: id(s.id), sid: s.sid, slug: s.slug, name: text(s.name, 20, "매장 이름"), base, pub: base || bool(s.pub) };
  });
  for (const [k, w] of [["id", "매장"], ["sid", "매장 ID"], ["slug", "매장 링크값"], ["name", "매장 이름"]]) unique(stores, k, w);
  if (stores.filter((s) => s.base).length !== 2) bad(BROKEN);

  const flows = unique(list(body.flows, LIMIT.flows, "플로우").map((f) => {
    if (!["draft", "live", "arch"].includes(f.status)) bad(BROKEN);
    if (!isMain(f.entry)) bad("시작 메인이 없는 플로우가 있습니다.");
    const lay = {}, links = {};
    for (const t of LAYT) lay[t] = layouts[t].includes(f.lay?.[t]) ? f.lay[t] : bad("레이아웃을 고르지 않은 플로우가 있습니다.");
    for (const k of PICKS) {
      const to = f.links?.[k];
      if (to && !isMain(to)) bad(BROKEN);
      if (to) links[k] = to; else if (f.status === "live") bad("운영 중인 플로우에 연결하지 않은 버튼이 있습니다.");
    }
    return { id: id(f.id), name: text(f.name, 30, "플로우 이름"), status: f.status, ratio: int(f.ratio, 100), entry: f.entry, lay, copied: text(f.copied, 30, "복제한 플로우", true), updated: text(f.updated, 16, "수정 시각", true), links };
  }), "id", "플로우");
  if (!flows.length) bad(BROKEN);
  for (const f of flows.filter((x) => x.status === "live")) {
    const sum = flows.filter((x) => x.status === "live" && x.entry === f.entry).reduce((a, x) => a + x.ratio, 0);
    if (sum !== 100) bad("시작 메인이 같은 운영 중 플로우의 방문자 비율 합계가 100%가 아닙니다.");
  }

  const free = unique(list(body.free, LIMIT.free, "자유 링크").map((l) => {
    if (!nodes.some((n) => n.id === l.from)) bad(BROKEN);
    const o = { id: id(l.id), from: l.from, label: text(l.label, 40, "자유 링크 문구") };
    if (l.sel != null) {
      if (typeof l.sel !== "string" || l.sel.length > 600 || !SEL_RE.test(l.sel) || !isMain(l.from)) bad(BROKEN);
      o.sel = l.sel; o.spot = text(l.spot, 60, "배너 글자");
    }
    if (l.url) {
      if (typeof l.url !== "string" || l.url.length > 300 || !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(l.url)) bad("외부 주소는 https://로 시작해야 합니다.");
      return { ...o, url: l.url };
    }
    return { ...o, to: id(l.to), param: text(l.param, 40, "자유 링크 값", true) };
  }), "id", "자유 링크");
  if (new Set(free.filter((l) => l.sel).map((l) => l.from + l.sel)).size !== free.filter((l) => l.sel).length) bad("배너 하나에 링크를 둘 이상 걸 수 없습니다.");

  return { nodes, layouts, stores, storeSeq: int(body.storeSeq, 999999), flows, free };
}

async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!ALLOWED_ORIGINS.includes(req.headers.get("origin"))) return json({ error: "관리자 화면에서만 저장할 수 있습니다." }, 403, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body, next;
  try {
    const raw = await req.text();
    if (raw.length > LIMIT.size) return json({ error: "저장할 내용이 너무 많습니다." }, 413, h);
    body = JSON.parse(raw);
  } catch (_) { return json({ error: BROKEN }, 400, h); }
  try { next = read(body); } catch (err) { if (err instanceof Bad) return json({ error: err.message }, 400, h); throw err; }

  try {
    const head = await gh("GET", `/git/ref/heads/${BRANCH}`);
    const baseSha = head.object.sha;
    let old = {};
    try { old = JSON.parse((await readFile(FLOW_PATH, baseSha)) || "{}") || {}; } catch (err) { if (!(err instanceof SyntaxError)) throw err; }
    const { v, ...before } = old;
    if (v && JSON.stringify(before) === JSON.stringify(next)) return json({ ok: true, same: true, flow: old }, 200, h);
    // 관리자를 연 뒤 다른 곳에서 먼저 저장했으면 덮어쓰지 않는다 (base : 관리자가 보고 있던 연결의 v)
    if ((Number(v) || 0) !== (Number(body.base) || 0)) return json({ error: "다른 곳에서 먼저 저장한 연결이 있습니다. 1~2분 뒤 새로고침하고 다시 해 주세요." }, 409, h);

    const flow = { v: Math.max(Date.now(), (Number(v) || 0) + 1), ...next };   // v 가 큰 쪽이 새 연결
    const c = await commitFiles(baseSha, { [FLOW_PATH]: JSON.stringify(flow, null, "\t") + "\n" }, `${FLOW_PREFIX}\n\n- 운영 중: ${next.flows.filter((f) => f.status === "live").map((f) => f.name).join(", ") || "없음"}`);
    return json({ ok: true, commit: c.sha, url: c.url, pages: c.pages, flow }, 200, h);
  } catch (err) {
    return githubError(err, json, h, "연결을 저장하지 못했습니다.");
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
