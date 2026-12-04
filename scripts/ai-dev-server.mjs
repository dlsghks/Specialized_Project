// 로컬 테스트용 AI 서버 (배포에는 쓰이지 않음)
// Vercel의 api/chat.ts 를 내 PC에서 그대로 실행해서, npm run dev 화면의 AI 어시스턴트가 Gemini와 대화할 수 있게 합니다.
//
// 사용법
//   1) 프로젝트 폴더의 .env 파일에 한 줄 추가:  GEMINI_API_KEY=내_API_키
//      (.env 는 .gitignore 에 포함되어 커밋되지 않습니다. 키 앞에 VITE_ 를 붙이지 마세요!)
//   2) 터미널 1:  node --env-file=.env scripts/ai-dev-server.mjs
//   3) 터미널 2:  npm run dev
// Node.js 22.18 이상 필요 (TypeScript 파일을 바로 실행하기 위해)
import { createServer } from "node:http";
import { POST } from "../api/chat.ts";

const PORT = Number(process.env.AI_PORT) || 8787;
const isLocalOrigin = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? "");

createServer(async (req, res) => {
    // 로컬 개발 화면(localhost)에서 오는 요청만 허용
    const cors = isLocalOrigin(req.headers.origin)
        ? { "Access-Control-Allow-Origin": req.headers.origin, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS" }
        : {};
    if (req.method === "OPTIONS") {
        res.writeHead(204, cors);
        return res.end();
    }
    if (req.method !== "POST" || !req.url?.startsWith("/api/chat")) {
        res.writeHead(404, cors);
        return res.end();
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const response = await POST(
        new Request(`http://localhost${req.url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: Buffer.concat(chunks) }),
    );
    const text = await response.text();
    // 응답을 먼저 보내고 로그는 나중에 (cmd 창이 '선택' 모드로 멈춰도 답변은 전달되도록)
    res.writeHead(response.status, { ...cors, "Content-Type": "application/json; charset=utf-8" });
    res.end(text);
    console.log(`[AI] ${response.status} ${text.slice(0, 80)}`);
})
    .on("error", (error) => {
        if (error.code === "EADDRINUSE") {
            console.error(`⚠ ${PORT} 포트를 이미 다른 창의 AI 서버가 쓰고 있어요. 그 창을 닫거나(Ctrl+C) 그대로 사용하세요.`);
            process.exit(1);
        }
        throw error;
    })
    .listen(PORT, "127.0.0.1", () => {
    console.log(`로컬 AI 서버 실행 중: http://localhost:${PORT}/api/chat`);
    if (!process.env.GEMINI_API_KEY) console.warn("⚠ GEMINI_API_KEY 가 없습니다. .env 파일과 --env-file=.env 옵션을 확인하세요.");
});
