// 저장·기록 서버가 같이 쓰는 GitHub 함수. 토큰은 Vercel 환경 변수 GITHUB_TOKEN 에만 둔다
export const REPO = process.env.GITHUB_REPO || "boleeten/std-rwd";
export const BRANCH = "main";
export const PAGES_BRANCH = "gh-pages";
// 수정 도구를 쓰는 페이지 : 저장할 수 있는 파일은 여기 적은 것뿐이다. 페이지가 보낸 이름(page)으로 고른다
//  - css    : 새 CSS 를 덧붙이는 파일, cssAll : Claude 에게 참고로 보내는 CSS (부르는 순서)
//  - scope  : 추가 CSS 선택자의 앞부분. 두 메인이 main_rwd_new.css 와 코너 번호(module_N)를 같이 쓰므로 서로 번지지 않게 한다
export const PAGES = {
  main: {
    name: "패션 메인",
    html: "main-claude/main_rwd.html",
    css: "main-claude/css/main_rwd_new.css",
    cssAll: ["main-claude/css/main_rwd_new.css"],
    scope: ".root-main:not(.tp-mall)",
  },
  main2: {
    name: "종합몰 메인",
    html: "main-claude/main2_rwd.html",
    css: "main-claude/css/main2_rwd_new.css",
    cssAll: ["main-claude/css/main_rwd_new.css", "main-claude/css/main2_rwd_new.css"],
    scope: ".root-main.tp-mall",
  },
};
// 이름을 안 보낸 예전 화면(브라우저에 남은 파일)은 패션 메인이다. 모르는 이름은 null
export const pageKey = (v) => (v == null || v === "" ? "main" : typeof v === "string" && Object.hasOwn(PAGES, v) ? v : null);
// 커밋 제목으로 어느 페이지 기록인지 구분한다. 페이지 이름이 없으면 패션 메인
export const pageOfTitle = (title) => Object.keys(PAGES).find((k) => title.includes(`(${PAGES[k].name}`)) || "main";
export const LINKS_PATH = "common-claude/js/pv_links.js";
export const SITE_PATH = "common-claude/site.json";
export const SITE_PREFIX = "관리자: 사이트 설정 저장";
export const GNB_PATH = "common-claude/gnb.json";
export const GNB_PREFIX = "관리자: GNB 메뉴 저장";
export const FLOW_PATH = "common-claude/flow.json";
export const FLOW_PREFIX = "관리자: 페이지 연결 저장";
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
