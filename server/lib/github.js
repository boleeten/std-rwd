// 저장·기록 서버가 같이 쓰는 GitHub 함수. 토큰은 Vercel 환경 변수 GITHUB_TOKEN 에만 둔다
export const REPO = process.env.GITHUB_REPO || "boleeten/std-rwd";
export const BRANCH = "main";
export const PAGES_BRANCH = "gh-pages";
export const HTML_PATH = "main-claude/main_rwd.html";
export const CSS_PATH = "main-claude/css/main_rwd_new.css";
export const LINKS_PATH = "common-claude/js/pv_links.js";
export const SAVE_PREFIX = "메인: Claude 수정 저장";
export const LINK_PREFIX = "메인: 링크 저장";
export const REVERT_PREFIX = "메인: Claude 수정 되돌림";

export async function gh(method, path, body) {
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

export async function readFile(path, ref) {
  try {
    const data = await gh("GET", `/contents/${path}?ref=${ref}`);
    return Buffer.from(data.content, "base64").toString("utf8");
  } catch (err) {
    if (err.status === 404) return null;            // 그 시점에 파일이 없었음
    throw err;
  }
}

// 파일 여러 개(메인 HTML·CSS, 링크 목록)를 한 번에 커밋하고 main 과 gh-pages 를 옮긴다
export async function commitFiles(baseSha, files, message) {
  const baseCommit = await gh("GET", `/git/commits/${baseSha}`);
  const tree = await gh("POST", "/git/trees", {
    base_tree: baseCommit.tree.sha,
    tree: Object.entries(files).map(([path, content]) => ({ path, mode: "100644", type: "blob", content })),
  });
  const commit = await gh("POST", "/git/commits", { message, tree: tree.sha, parents: [baseSha] });
  await gh("PATCH", `/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false });
  let pages = true;
  try { await gh("PATCH", `/git/refs/heads/${PAGES_BRANCH}`, { sha: commit.sha, force: false }); } catch (_) { pages = false; }
  return { sha: commit.sha, url: `https://github.com/${REPO}/commit/${commit.sha}`, pages };
}

export function githubError(err, json, h, fallback) {
  console.error("github error", err.status, err.message);
  if (err.status === 401 || err.status === 403) return json({ error: "GitHub 토큰 권한이 없습니다. 토큰을 확인해 주세요." }, 502, h);
  if (err.status === 409 || err.status === 422) return json({ error: "그 사이에 저장소가 바뀌었습니다. 새로고침 후 다시 해 주세요." }, 409, h);
  return json({ error: err.message || fallback }, 500, h);
}
