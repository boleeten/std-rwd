// [미리보기 전용] 메인 수정 요청 도구의 중간 서버 (Vercel Function)
// - 페이지(main_rwd_editor.js)가 고른 요소와 요청 문구를 보내면 Claude에게 넘기고, 바뀐 HTML·CSS를 돌려준다
// - API 키는 이 파일에 없다. Vercel 프로젝트 설정 > Environment Variables 에 ANTHROPIC_API_KEY 로 저장한다
// - 키가 워크스페이스에 묶이지 않았으면 ANTHROPIC_WORKSPACE_ID(wrkspc_...)도 넣는다
// - 아무나 호출해 요금이 나가지 않도록 EDIT_PASSCODE(환경 변수)와 같은 값을 보낸 요청만 받는다
import Anthropic from "@anthropic-ai/sdk";

const ALLOWED_ORIGINS = ["https://boleeten.github.io", "http://localhost:8766"];
const CSS_URL = "https://boleeten.github.io/std-rwd/main-claude/css/main_rwd_new.css";
const MAX_REQUESTS = 10;
const MAX_HTML = 20000;
const MAX_TEXT = 1000;

const SYSTEM = `너는 쇼핑몰 STANDARD V3의 퍼블리셔다. 디자이너가 메인 페이지에서 고른 요소와 바꿀 내용을 받아, 그 요소를 바꾼 HTML과 필요한 CSS를 만든다.

규칙
- jQuery 3.6.0 / 정적 HTML·CSS 기준. React, Vue, Tailwind, CSS 변수(--x)를 쓰지 않는다.
- 기존 클래스를 먼저 재사용한다. 아래 CSS에 있는 클래스·구조를 그대로 따른다. 클래스 이름을 지어내야 하면 옆 코드의 이름 방식을 따른다.
- 새로 만든 CSS 규칙 앞에는 /* [신규] 이유 */ 주석을 단다.
- 포인트 색은 색상값 대신 sp-tx / sp-bg / sp-bgc 클래스를 쓴다.
- 접근성 유지: img alt, button type="button", 아이콘 버튼 aria-label, 숫자만 보이는 곳에 ir 설명.
- 요청 범위만 바꾼다. 고른 요소 바깥은 건드리지 않는다. 디자인에 없는 상태를 임의로 만들지 않는다.
- CSS 선택자는 다른 코너에 번지지 않게 고른 요소가 속한 코너 [data-anchor="module_N"] 로 시작한다.
- 반응형: PC 기본, @media (max-width:1023px) 태블릿, @media (max-width:599px) 모바일.
- html 에는 고른 요소 하나를 대신할 HTML 전체(outerHTML)를 넣는다. 바꿀 필요가 없으면 받은 HTML을 그대로 넣는다.
- css 에는 추가할 CSS만 넣는다. 없으면 빈 문자열.
- 부모 구조는 참고용이다. 바꿀 수 있는 것은 고른 요소 하나뿐이다. 요청을 제대로 하려면 고른 요소 바깥(형제·부모)을 바꿔야 하면, 제목 태그 안에 링크를 넣는 식으로 억지로 안에 넣지 말고 html 은 받은 그대로 두고 note 에 "상위 요소로 넓혀서 다시 보내 주세요"라고 쓴다.
- note 에는 무엇을 바꿨는지 디자이너가 알아볼 수 있게 한국어 한두 문장으로 쓴다. 요청을 따를 수 없으면 html 은 받은 그대로 두고 이유를 note 에 쓴다.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["results"],
  properties: {
    results: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["no", "html", "css", "note"],
        properties: {
          no: { type: "integer" },
          html: { type: "string" },
          css: { type: "string" },
          note: { type: "string" },
        },
      },
    },
  },
};

let cssCache = "";
async function siteCss() {
  if (cssCache) return cssCache;
  try {
    const res = await fetch(CSS_URL);
    if (res.ok) cssCache = await res.text();
  } catch (_) { /* CSS 없이도 진행 */ }
  return cssCache;
}

function cors(origin) {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-edit-pass, authorization, apikey",
    "Vary": "Origin",
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
}

// 워크스페이스에 묶이지 않은 키는 어느 워크스페이스를 쓸지 알려야 한다 (환경 변수 ANTHROPIC_WORKSPACE_ID, wrkspc_...)
const workspace = process.env.ANTHROPIC_WORKSPACE_ID;
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  ...(workspace ? { defaultHeaders: { "anthropic-workspace-id": workspace } } : {}),
});

async function handle(req) {
  const h = cors(req.headers.get("origin"));

  const pass = process.env.EDIT_PASSCODE;
  if (!pass || req.headers.get("x-edit-pass") !== pass) {
    return json({ error: "암호가 맞지 않습니다." }, 401, h);
  }

  let body;
  try { body = await req.json(); } catch (_) { return json({ error: "보낸 내용을 읽을 수 없습니다." }, 400, h); }

  const list = Array.isArray(body.requests) ? body.requests : [];
  if (!list.length) return json({ error: "보낼 요청이 없습니다." }, 400, h);
  if (list.length > MAX_REQUESTS) return json({ error: `한 번에 ${MAX_REQUESTS}개까지 보낼 수 있습니다.` }, 400, h);
  for (const r of list) {
    if (typeof r.html !== "string" || r.html.length > MAX_HTML) return json({ error: `${r.no}번 요소가 너무 큽니다. 더 작은 요소를 골라 주세요.` }, 400, h);
    if (typeof r.text !== "string" || !r.text.trim() || r.text.length > MAX_TEXT) return json({ error: `${r.no}번에 바꿀 내용을 적어 주세요.` }, 400, h);
  }

  const css = await siteCss();
  const task = list.map((r) =>
    `### ${r.no}번\n요소: ${r.element}\n위치: ${r.path}\n바꿀 내용: ${r.text}\n현재 HTML:\n${r.html}` +
    (typeof r.parent === "string" && r.parent ? `\n부모 구조(참고용, 바꿀 수 없음):\n${r.parent.slice(0, 3000)}` : "")
  ).join("\n\n");

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: [
        { type: "text", text: SYSTEM },
        { type: "text", text: "현재 메인 CSS (main_rwd_new.css):\n" + css, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: "아래 요소들을 요청대로 바꿔 줘. 번호마다 결과 하나씩.\n\n" + task }],
    });

    if (response.stop_reason === "refusal") {
      return json({ error: "Claude가 이 요청을 처리하지 않았습니다. 문구를 바꿔 다시 보내 주세요." }, 422, h);
    }
    if (response.stop_reason === "max_tokens") {
      return json({ error: "결과가 너무 길어 끊겼습니다. 요소를 나눠서 보내 주세요." }, 422, h);
    }
    let text = "";
    for (const block of response.content) if (block.type === "text") text += block.text;
    const out = JSON.parse(text);
    return json({ results: out.results, usage: response.usage }, 200, h);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "서버의 API 키가 맞지 않습니다." }, 500, h);
    if (err instanceof Anthropic.RateLimitError) return json({ error: "요청이 많습니다. 잠시 뒤 다시 보내 주세요." }, 429, h);
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return json({ error: `Claude API 오류 (${err.status}) ${err.message}`.slice(0, 400) }, 502, h);
    }
    if (err instanceof SyntaxError) return json({ error: "Claude 결과를 읽지 못했습니다. 다시 보내 주세요." }, 502, h);
    console.error("server error", err);
    return json({ error: "서버 오류" }, 500, h);
  }
}

export function OPTIONS(req) {
  return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export function POST(req) {
  return handle(req);
}
