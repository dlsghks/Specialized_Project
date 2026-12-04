// 서버 함수(/api/chat, Vercel)를 통해 Gemini에게 질문합니다.
// API 키는 서버에만 있고 이 파일(브라우저)에는 없습니다.
// 로컬 `npm run dev`에서는 scripts/ai-dev-server.mjs (8787 포트)를 사용합니다.
// 그 서버가 꺼져 있거나 실패하면 규칙 기반 답변이 대신 나옵니다.
import { catalogText, type ChatMessage } from "./assistantBrain";

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || (import.meta.env.DEV ? "http://localhost:8787/api/chat" : "/api/chat");
const TIMEOUT = 15000;

export const askAi = async (history: ChatMessage[], question: string): Promise<string> => {
    // 글이 있는 메시지만 대화 기록으로 전달
    const messages = [
        ...history.filter((m) => m.text).map((m) => ({ role: m.from === "user" ? "user" : "model", text: m.text as string })),
        { role: "user", text: question },
    ];

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT);
    try {
        const res = await fetch(ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages, catalog: catalogText() }),
            signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
        if (!res.ok || !data?.text) throw new Error(data?.error ?? `AI 응답 오류 (${res.status})`);
        return data.text;
    } finally {
        window.clearTimeout(timer);
    }
};
