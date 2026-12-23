// [미리보기 전용] 관리자 "사이트 설정 > 모두에게 적용" 서버 (Vercel Function)
// - 모서리·썸네일 비율·썸네일 막·브랜드 컬러를 common-claude/site.json 에 저장한다. main 과 gh-pages 를 함께 올린다
// - 정해진 값 네 가지만 받는다. 다른 파일은 바꾸지 않는다
// - 암호를 묻지 않는다 (2026-12-23 디자이너 결정). 관리자 주소를 아는 누구나 바꿀 수 있다. 우리 화면에서 보낸 요청만 받지만 이것은 암호를 대신하지 못한다
import { cors, json, ALLOWED_ORIGINS } from "../lib/http.js";
import { gh, readFile, commitFiles, githubError, BRANCH, SITE_PATH, SITE_PREFIX } from "../lib/github.js";

const FLAGS = { "std-round": ["사각", "라운드"], "std-rectangle": ["썸네일 1:1", "썸네일 3:4"], "std-dim": ["썸네일 막 끔", "썸네일 막 켬"] };
const POINT_RE = /^p-color_(?:[0-9]|1[01])$/;

async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!ALLOWED_ORIGINS.includes(req.headers.get("origin"))) return json({ error: "관리자 화면에서만 적용할 수 있습니다." }, 403, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }
  if (!body || typeof body !== "object") return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h);
  const point = String(body.point || "");
  if (!POINT_RE.test(point)) return json({ error: "브랜드 컬러 값이 맞지 않습니다." }, 400, h);
  const next = { point };
  for (const k of Object.keys(FLAGS)) {
    if (typeof body[k] !== "boolean") return json({ error: "사이트 설정 값이 맞지 않습니다." }, 400, h);
    next[k] = body[k];
  }

  try {
    const head = await gh("GET", `/git/ref/heads/${BRANCH}`);
    const baseSha = head.object.sha;
    let old = {};
    try { old = JSON.parse((await readFile(SITE_PATH, baseSha)) || "{}") || {}; } catch (err) { if (!(err instanceof SyntaxError)) throw err; }
    // 이미 같은 설정이면 커밋하지 않고 성공으로 답한다
    if (old.v && Object.keys(next).every((k) => old[k] === next[k])) return json({ ok: true, same: true, site: old }, 200, h);

    const site = { v: Math.max(Date.now(), (Number(old.v) || 0) + 1), ...next };   // v 가 큰 쪽이 새 설정
    const memo = [point, ...Object.keys(FLAGS).map((k) => FLAGS[k][next[k] ? 1 : 0])].join(", ");
    const c = await commitFiles(baseSha, { [SITE_PATH]: JSON.stringify(site, null, "\t") + "\n" }, `${SITE_PREFIX}\n\n- ${memo}`);
    return json({ ok: true, commit: c.sha, url: c.url, pages: c.pages, site }, 200, h);
  } catch (err) {
    return githubError(err, json, h, "사이트 설정을 저장하지 못했습니다.");
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
