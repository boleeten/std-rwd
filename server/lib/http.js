// 서버 함수들이 같이 쓰는 것 : 허용 주소(CORS), JSON 응답, 암호 확인
export const ALLOWED_ORIGINS = ["https://boleeten.github.io", "http://localhost:8766"];

export function cors(origin) {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-edit-pass, authorization, apikey",
    "Vary": "Origin",
  };
}

export function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
}

// 아무나 호출해 요금이 나가거나 파일이 바뀌지 않도록, EDIT_PASSCODE(환경 변수)와 같은 값을 보낸 요청만 받는다
export function passOk(req) {
  const pass = process.env.EDIT_PASSCODE;
  return Boolean(pass) && req.headers.get("x-edit-pass") === pass;
}
