// [미리보기 전용] 메인 수정 요청 도구의 "저장 기록" 서버 (Vercel Function)
// - list   : 수정 도구로 저장한 기록(커밋)을 최근 것부터 보여 준다. 되돌린 기록은 표시한다
// - revert : 고른 저장 하나만 되돌린다. 그 저장이 바꾼 줄만 원래대로 돌리고, 그 뒤의 다른 수정은 그대로 둔다
//            같은 자리를 나중에 다시 고쳤으면 되돌리지 않고 이유를 알려 준다
import { structuredPatch, reversePatch, applyPatch } from "diff";
import { cors, json, passOk } from "../lib/http.js";
import { gh, readFile, commitFiles, githubError, BRANCH, PAGES, pageKey, pageOfTitle, LINKS_PATH, SAVE_PREFIX, LINK_PREFIX, REVERT_PREFIX } from "../lib/github.js";

const LIST_SIZE = 30;
const FILES = [...Object.values(PAGES).flatMap((p) => [p.html, p.css]), LINKS_PATH];
const isSave = (msg) => msg.startsWith(SAVE_PREFIX) || msg.startsWith(LINK_PREFIX);   // 수정 저장 + 링크 저장

function parseSave(c) {
  const lines = c.commit.message.split("\n");
  return {
    sha: c.sha,
    date: c.commit.author.date,
    title: lines[0],
    requests: lines.slice(1).filter((l) => l.startsWith("- ")).map((l) => l.slice(2)),
    url: c.html_url,
  };
}

// key : 그 페이지에서 저장한 기록만. 없으면 모두
async function list(key) {
  // 메인 폴더와 링크 목록 파일의 기록을 합쳐 최근 것부터
  const [a, b] = await Promise.all([
    gh("GET", `/commits?sha=${BRANCH}&path=main-claude&per_page=100`),
    gh("GET", `/commits?sha=${BRANCH}&path=${LINKS_PATH}&per_page=100`),
  ]);
  const seen = new Set();
  const commits = [...a, ...b]
    .filter((c) => !seen.has(c.sha) && seen.add(c.sha))
    .sort((x, y) => new Date(y.commit.author.date) - new Date(x.commit.author.date));
  const reverted = new Set();
  for (const c of commits) {
    if (!c.commit.message.startsWith(REVERT_PREFIX)) continue;
    const m = c.commit.message.match(/^Revert: ([0-9a-f]{40})$/m);
    if (m) reverted.add(m[1]);
  }
  return commits
    .filter((c) => isSave(c.commit.message) && (!key || pageOfTitle(c.commit.message.split("\n")[0]) === key))
    .slice(0, LIST_SIZE)
    .map((c) => ({ ...parseSave(c), reverted: reverted.has(c.sha) }));
}

// 한 파일 : 그 저장의 바뀜(전 → 후)을 거꾸로 만들어 지금 파일에 적용한다
function undoFile(before, after, now) {
  if (before === after) return now;                              // 이 파일은 그 저장에서 안 바뀜
  if (now === after) return before;                              // 그 뒤로 안 바뀜 : 통째로 되돌림
  const patch = reversePatch(structuredPatch("f", "f", before ?? "", after ?? "", "", "", { context: 3 }));
  const out = applyPatch(now, patch);
  return out === false ? null : out;                             // null : 같은 자리가 다시 바뀌어 적용 불가
}

async function revert(sha) {
  const target = await gh("GET", `/commits/${sha}`);
  if (!isSave(target.commit.message)) {
    return { status: 400, body: { error: "수정 도구로 저장한 기록만 되돌릴 수 있습니다." } };
  }
  const page = pageOfTitle(target.commit.message.split("\n")[0]);
  const already = (await list(page)).find((s) => s.sha === sha);
  if (already && already.reverted) return { status: 400, body: { error: "이미 되돌린 기록입니다." } };

  const parent = target.parents[0].sha;
  const head = (await gh("GET", `/git/ref/heads/${BRANCH}`)).object.sha;
  const files = {};
  let changed = false;
  for (const path of FILES) {
    const [before, after, now] = await Promise.all([readFile(path, parent), readFile(path, sha), readFile(path, head)]);
    if (before == null || now == null) continue;                  // 그 시점에 없던 파일 : 건드리지 않음
    const out = undoFile(before, after, now);
    if (out === null) {
      return { status: 409, body: { error: "그 뒤에 같은 자리를 다시 고쳐서 이 기록만 되돌릴 수 없습니다. 더 최근 기록부터 되돌리거나 퍼블리셔에게 요청해 주세요." } };
    }
    files[path] = out;
    if (out !== now) changed = true;
  }
  if (!changed) return { status: 400, body: { error: "이미 원래 상태라 되돌릴 것이 없습니다." } };

  const s = parseSave(target);
  const msg = `${REVERT_PREFIX} (${PAGES[page].name}, ${new Date(s.date).toISOString().slice(0, 10)} 저장분)\n\n${s.requests.map((r) => "- " + r).join("\n")}\n\nRevert: ${sha}`;
  const c = await commitFiles(head, files, msg);
  return { status: 200, body: { ok: true, commit: c.sha, url: c.url, pages: c.pages } };
}

async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!passOk(req)) return json({ error: "암호가 맞지 않습니다." }, 401, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }

  try {
    if (body.action === "list") {
      const key = pageKey(body.page);
      if (!key) return json({ error: "기록을 볼 수 없는 페이지입니다." }, 400, h);
      return json({ saves: await list(key) }, 200, h);
    }
    if (body.action === "revert") {
      if (typeof body.sha !== "string" || !/^[0-9a-f]{40}$/.test(body.sha)) return json({ error: "기록 번호가 맞지 않습니다." }, 400, h);
      const r = await revert(body.sha);
      return json(r.body, r.status, h);
    }
    return json({ error: "알 수 없는 요청입니다." }, 400, h);
  } catch (err) {
    return githubError(err, json, h, "기록을 처리하지 못했습니다.");
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
