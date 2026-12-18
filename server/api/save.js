// [미리보기 전용] 메인 수정 요청 도구의 "저장" 서버 (Vercel Function)
// - 미리보기에 적용한 Claude 수정(HTML·CSS)을 GitHub 저장소에 커밋한다. main 과 gh-pages 를 함께 올린다
// - 바꿀 수 있는 파일은 메인 HTML과 메인 신규 CSS 두 개뿐이다
// - GitHub 토큰은 이 파일에 없다. Vercel 환경 변수 GITHUB_TOKEN 에만 둔다 (저장소 Contents 읽기·쓰기 권한)
// - 고른 요소는 "코너(data-anchor) + 몇 번째 자식" 경로로 찾고, 태그와 글자가 맞을 때만 바꾼다
import { parse } from "parse5";
import { cors, json, passOk } from "../lib/http.js";

const REPO = process.env.GITHUB_REPO || "boleeten/std-rwd";
const BRANCH = "main";
const PAGES_BRANCH = "gh-pages";
const HTML_PATH = "main-claude/main_rwd.html";
const CSS_PATH = "main-claude/css/main_rwd_new.css";
const MAX_STEPS = 20;
const MAX_ITEMS = 50;
const MAX_HTML = 40000;

/* ---------- GitHub ---------- */
async function gh(method, path, body) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: {
      "Authorization": `Bearer ${process.env.GITHUB_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "std-rwd-editor",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`GitHub ${res.status} ${data.message || ""}`.trim());
    err.status = res.status;
    throw err;
  }
  return data;
}

async function readFile(path, ref) {
  const data = await gh("GET", `/contents/${path}?ref=${ref}`);
  return Buffer.from(data.content, "base64").toString("utf8");
}

/* ---------- HTML에서 고른 요소 찾기 ---------- */
const isEl = (n) => n && n.nodeName && n.nodeName[0] !== "#";
const kids = (n) => (n.childNodes || []).filter(isEl);

function findAnchor(node, anchor) {
  if (isEl(node) && (node.attrs || []).some((a) => a.name === "data-anchor" && a.value === anchor)) return node;
  for (const c of node.childNodes || []) {
    const f = findAnchor(c, anchor);
    if (f) return f;
  }
  return null;
}

function textOf(node) {
  if (node.nodeName === "#text") return node.value;
  return (node.childNodes || []).map(textOf).join("");
}
const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

function locate(doc, loc, beforeText) {
  let n = findAnchor(doc, loc.anchor);
  if (!n) throw new Error(`코너(${loc.anchor})를 파일에서 찾지 못했습니다.`);
  for (const step of loc.steps) {
    const k = kids(n)[step.i - 1];
    if (!k || k.tagName !== step.tag) throw new Error("파일 구조가 화면과 달라 위치를 찾지 못했습니다.");
    n = k;
  }
  if (norm(textOf(n)) !== norm(beforeText)) throw new Error("파일의 글자가 화면과 달라 저장하지 않았습니다.");
  if (!n.sourceCodeLocation) throw new Error("파일에서 위치를 읽지 못했습니다.");
  return n.sourceCodeLocation;
}

// Claude가 준 HTML의 둘째 줄부터 원래 자리의 들여쓰기(탭)를 붙인다
function indent(after, html, at) {
  const lineStart = html.lastIndexOf("\n", at - 1) + 1;
  const base = html.slice(lineStart, at);
  if (!/^[ \t]*$/.test(base)) return after;
  return after.split("\n").map((l, i) => (i && l.trim() ? base + l : l)).join("\n");
}

// 한 번 보낸 묶음(step)의 요소들을 파일 글자에 끼워 넣는다. 다른 부분의 줄바꿈·들여쓰기는 그대로 둔다
function applyStep(html, items) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
  const spots = items.map((it) => ({ ...locate(doc, it.loc, it.beforeText), after: it.after }));
  spots.sort((a, b) => b.startOffset - a.startOffset);
  for (let i = 1; i < spots.length; i++) {
    if (spots[i].endOffset > spots[i - 1].startOffset) throw new Error("겹치는 요소가 있어 저장하지 않았습니다.");
  }
  for (const s of spots) html = html.slice(0, s.startOffset) + indent(s.after, html, s.startOffset) + html.slice(s.endOffset);
  return html;
}

function validStep(step) {
  if (!step || !Array.isArray(step.items) || step.items.length > MAX_ITEMS) return false;
  if (typeof step.css !== "string" || step.css.length > MAX_HTML) return false;
  return step.items.every((it) =>
    it && it.loc && typeof it.loc.anchor === "string" && /^module_\d+$/.test(it.loc.anchor) &&
    Array.isArray(it.loc.steps) && it.loc.steps.every((s) => s && typeof s.tag === "string" && Number.isInteger(s.i) && s.i > 0) &&
    typeof it.after === "string" && it.after.length <= MAX_HTML && typeof it.beforeText === "string"
  );
}

// Claude가 준 HTML은 페이지에서 이미 걸렀지만, 저장 전에 한 번 더 스크립트와 on* 속성을 막는다
function unsafe(html) {
  return /<script\b/i.test(html) || /\son[a-z]+\s*=/i.test(html) || /javascript:/i.test(html);
}

/* ---------- 요청 처리 ---------- */
async function handle(req) {
  const h = cors(req.headers.get("origin"));
  if (!passOk(req)) return json({ error: "암호가 맞지 않습니다." }, 401, h);
  if (!process.env.GITHUB_TOKEN) return json({ error: "서버에 GitHub 토큰이 없습니다." }, 500, h);

  let body;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }
  const steps = Array.isArray(body.steps) ? body.steps : [];
  if (!steps.length) return json({ error: "저장할 내용이 없습니다." }, 400, h);
  if (steps.length > MAX_STEPS || !steps.every(validStep)) return json({ error: "저장할 내용 형식이 맞지 않습니다." }, 400, h);
  if (steps.some((s) => s.items.some((it) => unsafe(it.after)) || /javascript:|expression\(/i.test(s.css))) {
    return json({ error: "저장할 수 없는 코드(스크립트)가 들어 있습니다." }, 400, h);
  }

  try {
    const head = await gh("GET", `/git/ref/heads/${BRANCH}`);
    const baseSha = head.object.sha;
    const baseCommit = await gh("GET", `/git/commits/${baseSha}`);

    let html = await readFile(HTML_PATH, baseSha);
    let css = await readFile(CSS_PATH, baseSha);
    const origHtml = html, origCss = css;
    const today = new Date().toISOString().slice(0, 10);
    const lines = [];

    for (const step of steps) {
      if (step.items.length) html = applyStep(html, step.items);
      if (step.css.trim()) {
        css = css.replace(/\s*$/, "\n") + `\n/* ==== [신규] Claude 수정 저장 ${today} ==== */\n` + step.css.trim() + "\n";
      }
      for (const r of step.requests || []) lines.push(`- ${norm(r.element).slice(0, 80)}: ${norm(r.text).slice(0, 200)}`);
    }

    if (html === origHtml && css === origCss) return json({ error: "바뀐 내용이 없어 저장하지 않았습니다." }, 400, h);

    const tree = await gh("POST", "/git/trees", {
      base_tree: baseCommit.tree.sha,
      tree: [
        { path: HTML_PATH, mode: "100644", type: "blob", content: html },
        { path: CSS_PATH, mode: "100644", type: "blob", content: css },
      ],
    });
    const count = steps.reduce((n, s) => n + s.items.length, 0);
    const commit = await gh("POST", "/git/commits", {
      message: `메인: Claude 수정 저장 (요소 ${count}개)\n\n${lines.join("\n")}`,
      tree: tree.sha,
      parents: [baseSha],
    });
    await gh("PATCH", `/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false });

    let pages = true;
    try { await gh("PATCH", `/git/refs/heads/${PAGES_BRANCH}`, { sha: commit.sha, force: false }); } catch (_) { pages = false; }

    return json({
      ok: true,
      commit: commit.sha,
      url: `https://github.com/${REPO}/commit/${commit.sha}`,
      pages,
    }, 200, h);
  } catch (err) {
    console.error("save error", err.status, err.message);
    if (err.status === 401 || err.status === 403) return json({ error: "GitHub 토큰 권한이 없습니다. 토큰을 확인해 주세요." }, 502, h);
    if (err.status === 409 || err.status === 422) return json({ error: "그 사이에 저장소가 바뀌었습니다. 새로고침 후 다시 해 주세요." }, 409, h);
    return json({ error: err.message || "저장하지 못했습니다." }, 500, h);
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
