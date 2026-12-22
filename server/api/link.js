// [미리보기 전용] 메인 수정 요청 도구의 "링크 저장" 서버 (Vercel Function)
// - 고른 링크(a)의 주소를 common-claude/js/pv_links.js 의 SAVED_LINKS 목록에 저장한다. main 과 gh-pages 를 함께 올린다
// - 파일에서 @saved-links-start ~ @saved-links-end 사이만 바꾸고 나머지는 그대로 둔다
// - Claude 를 부르지 않는다 (입력한 값을 그대로 저장). 저장 기록에 남아 되돌릴 수 있다
import { cors, json, passOk } from "../lib/http.js";
import { gh, readFile, commitFiles, githubError, BRANCH, PAGES, pageKey, LINKS_PATH, LINK_PREFIX } from "../lib/github.js";

const START = "/* @saved-links-start */";
const END = "/* @saved-links-end */";
const MAX_LINKS = 300;
// 고른 요소 경로 : 코너(data-anchor) 아래 몇 번째 자식을 따라가는 모양만 받는다
const SEL_RE = /^\[data-anchor="module_\d+"\](?: > [a-z][a-z0-9]*:nth-child\(\d{1,3}\)){1,30}$/;
const PAGE_RE = /^[a-z][a-z0-9_]{0,29}$/;

const clean = (s, n) => String(s || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n);

function validUrl(u) {
  if (u.length > 500 || /[\s"'<>`\\]/.test(u)) return false;
  if (/^https?:\/\/[^/]/i.test(u)) return true;
  if (/^(\/|\.\.?\/|#)/.test(u)) return true;                 // 같은 사이트 안 주소
  return /^[a-z0-9_-]+(\/[a-z0-9_.-]+)*\.html([?#].*)?$/i.test(u);   // 저장소 기준 경로 (예: cart-claude/cart_rwd.html)
}

// 파일에서 저장된 목록 읽기
function readSaved(src) {
  const a = src.indexOf(START), b = src.indexOf(END);
  if (a < 0 || b < a) throw new Error("링크 목록 파일에서 저장 위치(@saved-links)를 찾지 못했습니다.");
  const m = src.slice(a + START.length, b).match(/var SAVED_LINKS = ([\s\S]*);\s*$/);
  if (!m) throw new Error("링크 목록 파일의 저장 목록 형식이 맞지 않습니다.");
  const list = JSON.parse(m[1]);
  if (!Array.isArray(list)) throw new Error("링크 목록 파일의 저장 목록 형식이 맞지 않습니다.");
  return { a, b, list };
}

function writeSaved(src, a, b, list) {
  const lineStart = src.lastIndexOf("\n", a) + 1;
  const tab = src.slice(lineStart, a);                         // 표시 줄의 들여쓰기
  const body = list.length
    ? "[\n" + list.map((l) => tab + "\t" + JSON.stringify(l)).join(",\n") + "\n" + tab + "]"
    : "[]";
  return src.slice(0, a + START.length) + "\n" + tab + "var SAVED_LINKS = " + body + ";\n" + tab + src.slice(b);
}

async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!passOk(req)) return json({ error: "암호가 맞지 않습니다." }, 401, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }
  const at = pageKey(body.at);                                 // 링크가 있는 페이지 (page 는 눌렀을 때 가는 페이지)
  if (!at) return json({ error: "링크를 저장할 수 없는 페이지입니다." }, 400, h);
  const sel = String(body.sel || "");
  const where = clean(body.where, 120);
  const page = String(body.page || "");
  const url = String(body.url || "").trim();
  if (!SEL_RE.test(sel) || sel.length > 600) return json({ error: "고른 요소의 위치 형식이 맞지 않습니다." }, 400, h);
  if (page && !PAGE_RE.test(page)) return json({ error: "페이지 이름이 맞지 않습니다." }, 400, h);
  if (url && !validUrl(url)) return json({ error: "주소 형식이 맞지 않습니다. https:// 로 시작하는 주소나 페이지 경로를 넣어 주세요." }, 400, h);
  if (page && url) return json({ error: "페이지와 주소 중 하나만 보내 주세요." }, 400, h);

  try {
    const head = await gh("GET", `/git/ref/heads/${BRANCH}`);
    const baseSha = head.object.sha;
    const src = await readFile(LINKS_PATH, baseSha);
    if (src == null) return json({ error: "링크 목록 파일이 저장소에 없습니다." }, 500, h);
    const { a, b, list } = readSaved(src);

    if (page && !new RegExp(`\\n\\s*${page}\\s*:\\s*\\{`).test(src)) {
      return json({ error: `링크 목록 파일의 PAGES 에 '${page}' 페이지가 없습니다.` }, 400, h);
    }

    const rest = list.filter((l) => l && !(l.sel === sel && (l.at || "main") === at));
    const removed = rest.length !== list.length;
    if (!page && !url && !removed) return json({ error: "지울 링크가 없습니다." }, 400, h);
    const next = page || url ? [...rest, { at, where, sel, ...(page ? { page } : { url }) }] : rest;
    if (next.length > MAX_LINKS) return json({ error: "저장한 링크가 너무 많습니다." }, 400, h);

    const out = writeSaved(src, a, b, next);
    if (out === src) return json({ error: "바뀐 내용이 없어 저장하지 않았습니다." }, 400, h);

    const target = page ? `${page} 페이지` : url ? url : "링크 지움";
    const c = await commitFiles(baseSha, { [LINKS_PATH]: out }, `${LINK_PREFIX} (${PAGES[at].name})\n\n- ${where || "링크"}: ${clean(target, 200)}`);
    return json({ ok: true, commit: c.sha, url: c.url, pages: c.pages, saved: next }, 200, h);
  } catch (err) {
    if (err instanceof SyntaxError) return json({ error: "링크 목록 파일의 저장 목록을 읽지 못했습니다(JSON 형식 오류)." }, 500, h);
    return githubError(err, json, h, "링크를 저장하지 못했습니다.");
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
