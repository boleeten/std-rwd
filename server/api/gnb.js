// [미리보기 전용] 관리자 "GNB 메뉴 관리 > 저장" 서버 (Vercel Function)
// - 대·중·소카테고리와 오른쪽 메뉴의 이름, 이동할 페이지, 순서, 노출을 common-claude/gnb.json 에 저장한다. main 과 gh-pages 를 함께 올린다
// - 글자와 페이지 이름만 받는다(주소·HTML 은 받지 않음). 화면에는 글자로만 넣는다(pv_gnb.js). 다른 파일은 바꾸지 않는다
// - 암호를 묻지 않는다 (2026-12-23 디자이너 결정). 관리자 주소를 아는 누구나 바꿀 수 있다. 우리 화면에서 보낸 요청만 받지만 이것은 암호를 대신하지 못한다
import { cors, json, ALLOWED_ORIGINS } from "../lib/http.js";
import { gh, readFile, commitFiles, githubError, BRANCH, GNB_PATH, GNB_PREFIX } from "../lib/github.js";

// 개수와 글자 수 제한 : 관리자 화면(admin.js 의 LIMIT)과 같은 값
const LIMIT = { cate: 12, shop: 6, sub: 10, item: 30, menu: 12, name: 40 };
class Bad extends Error {}

function name(v, max, what) {
  if (typeof v !== "string") throw new Bad(`${what} 이름을 읽을 수 없습니다.`);
  const s = v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!s) throw new Bad(`이름이 빈 ${what}가 있습니다.`);
  if ([...s].length > max) throw new Bad(`${what} 이름은 ${max}자까지 넣을 수 있습니다.`);
  return s;
}
function list(v, max, what) {
  if (!Array.isArray(v)) throw new Bad("보낸 내용을 읽을 수 없습니다.");
  if (v.length > max) throw new Bad(`${what}는 ${max}개까지 넣을 수 있습니다.`);
  return v;
}
// 상위와 상관없이 같은 단계에서 이름이 겹치면 받지 않는다 (관리자 화면의 dups 와 같은 기준)
function unique(arr, what) {
  if (new Set(arr.map((m) => m.name.toLowerCase())).size !== arr.length) throw new Bad(`중복된 ${what} 이름이 있습니다. 다른 이름을 입력해 주세요.`);
  return arr;
}
// 이름 + 이동할 페이지 : 중·소카테고리
function link(m, max, what) {
  if (!m || typeof m !== "object") throw new Bad("보낸 내용을 읽을 수 없습니다.");
  const page = m.page == null ? "" : m.page;
  if (typeof page !== "string" || !/^[a-z0-9_-]{0,20}$/i.test(page)) throw new Bad("이동할 페이지 값이 맞지 않습니다.");
  return { name: name(m.name, max, what), page };
}
// 대카테고리와 쇼핑 메뉴는 노출까지
function menu(m, what) {
  const o = link(m, LIMIT.menu, what);
  if (typeof m.show !== "boolean") throw new Bad("노출 값이 맞지 않습니다.");
  return { ...o, show: m.show };
}
function read(body) {
  if (!body || typeof body !== "object") throw new Bad("보낸 내용을 읽을 수 없습니다.");
  const cate = list(body.cate, LIMIT.cate, "대카테고리").map((m) => ({
      ...menu(m, "대카테고리"),
      sub: list(m.sub, LIMIT.sub, "중카테고리").map((s) => ({
        ...link(s, LIMIT.name, "중카테고리"),
        items: list(s.items, LIMIT.item, "소카테고리").map((t) => link(typeof t === "string" ? { name: t } : t, LIMIT.name, "소카테고리")),
      })),
    }));
  const sub = cate.flatMap((m) => m.sub);
  unique(cate, "대카테고리"); unique(sub, "중카테고리"); unique(sub.flatMap((s) => s.items), "소카테고리");
  return {
    cate,
    shop: unique(list(body.shop, LIMIT.shop, "쇼핑 메뉴").map((m) => menu(m, "쇼핑 메뉴")), "쇼핑 메뉴"),
  };
}

async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!ALLOWED_ORIGINS.includes(req.headers.get("origin"))) return json({ error: "관리자 화면에서만 저장할 수 있습니다." }, 403, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body, next;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }
  try { next = read(body); } catch (err) { if (err instanceof Bad) return json({ error: err.message }, 400, h); throw err; }

  try {
    const head = await gh("GET", `/git/ref/heads/${BRANCH}`);
    const baseSha = head.object.sha;
    let old = {};
    try { old = JSON.parse((await readFile(GNB_PATH, baseSha)) || "{}") || {}; } catch (err) { if (!(err instanceof SyntaxError)) throw err; }
    // 이미 같은 메뉴면 커밋하지 않고 성공으로 답한다
    if (old.v && JSON.stringify({ cate: old.cate, shop: old.shop }) === JSON.stringify(next)) return json({ ok: true, same: true, gnb: old }, 200, h);
    // 관리자를 연 뒤 다른 곳에서 먼저 저장했으면 덮어쓰지 않는다 (base : 관리자가 보고 있던 메뉴의 v)
    if ((Number(old.v) || 0) !== (Number(body.base) || 0)) return json({ error: "다른 곳에서 먼저 저장한 메뉴가 있습니다. 1~2분 뒤 새로고침하고 다시 해 주세요." }, 409, h);

    const gnb = { v: Math.max(Date.now(), (Number(old.v) || 0) + 1), ...next };   // v 가 큰 쪽이 새 메뉴
    const c = await commitFiles(baseSha, { [GNB_PATH]: JSON.stringify(gnb, null, "\t") + "\n" }, `${GNB_PREFIX}\n\n- 카테고리: ${next.cate.map((m) => m.name).join(", ") || "없음"}\n- 쇼핑 메뉴: ${next.shop.map((m) => m.name).join(", ") || "없음"}`);
    return json({ ok: true, commit: c.sha, url: c.url, pages: c.pages, gnb }, 200, h);
  } catch (err) {
    return githubError(err, json, h, "메뉴를 저장하지 못했습니다.");
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
