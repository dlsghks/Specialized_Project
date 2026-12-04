/// <reference types="node" />

// Vercel 서버리스 함수: POST /api/chat
// 브라우저 → 이 함수 → Gemini API 순서로 호출해서 API 키가 브라우저에 노출되지 않게 합니다.
// 필요한 환경변수 (Vercel 프로젝트 Settings > Environment Variables)
//   GEMINI_API_KEY  : Gemini API 키 (필수)
//   GEMINI_MODEL    : 사용할 모델 (선택, 기본값은 아래 DEFAULT_MODEL)

const DEFAULT_MODEL = "gemini-3.5-flash-lite"; // 무료 등급에서 사용 가능한 안정 버전 모델
const MAX_TURNS = 10; // 최근 대화 몇 개까지 보낼지
const MAX_TEXT = 500; // 메시지 한 개 최대 글자 수
const MAX_CATALOG = 10000; // 상품 목록 최대 글자 수 (바이크 + 장비)

interface GeminiResponse {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

interface ChatTurn {
    role: "user" | "model";
    text: string;
}

const SYSTEM_PROMPT = `너는 스페셜라이즈드(Specialized) 자전거 공식 온라인몰의 "AI 라이드 어시스턴트"야.
규칙:
- 항상 한국어 존댓말로, 3~4문장 이내로 짧고 친절하게 답해.
- 자전거, 라이딩, 사이즈, 장비, 이 쇼핑몰 이용 방법에 대한 질문만 답하고, 관계없는 질문은 정중히 자전거 이야기로 돌려.
- 추천을 요청하면 먼저 용도(로드/산악/그래블 등)에 맞는 고르는 기준을 한두 문장으로 설명하고, 아래 [상품 목록]에서 알맞은 상품을 1~3개 골라 이름과 가격을 함께 추천해. 용도를 모르면 추천한 뒤 어떤 라이딩을 하는지 되물어.
- 상품명과 가격은 [상품 목록]에 있는 것만 말해. 목록에 없는 상품이나 가격은 지어내지 말고, 일반적인 고르는 방법만 안내해.
- 정확한 사이즈, 재고, 배송, 환불은 단정하지 말고 매장 피팅이나 고객지원을 권해.
- 사이트 기능을 안내할 때는 메뉴 이름만 말해: 상품 목록, 3D 커스터마이즈, 바이크 파인더, 매장 찾기, 시승 예약, 커뮤니티, 고객지원, 장바구니, 마이페이지.
- 마크다운 표나 제목은 쓰지 말고, 강조가 필요하면 **굵게**만 써.`;

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

const isTurn = (v: unknown): v is ChatTurn =>
    typeof v === "object" && v !== null && ((v as ChatTurn).role === "user" || (v as ChatTurn).role === "model") && typeof (v as ChatTurn).text === "string";

export async function POST(request: Request) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return json({ error: "GEMINI_API_KEY 환경변수가 설정되지 않았습니다." }, 500);

    let body: { messages?: unknown; catalog?: unknown };
    try {
        const payload: unknown = await request.json();
        if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
            return json({ error: "잘못된 요청입니다." }, 400);
        }
        body = payload;
    } catch {
        return json({ error: "잘못된 요청입니다." }, 400);
    }

    // 입력 정리: 최근 대화만, 너무 긴 글은 자르기
    const turns = (Array.isArray(body.messages) ? body.messages : [])
        .filter(isTurn)
        .map((t) => ({ role: t.role, text: t.text.trim().slice(0, MAX_TEXT) }))
        .filter((t) => t.text)
        .slice(-MAX_TURNS);
    // Gemini는 user로 시작해야 해서 앞쪽 model 메시지는 제거
    while (turns.length && turns[0].role !== "user") turns.shift();
    if (!turns.length || turns[turns.length - 1].role !== "user") return json({ error: "질문이 없습니다." }, 400);

    const catalog = typeof body.catalog === "string" ? body.catalog.slice(0, MAX_CATALOG) : "";
    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n\n[상품 목록]\n${catalog || "(없음)"}` }] },
                contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
                generationConfig: { maxOutputTokens: 600 },
            }),
        });

        const data = (await res.json().catch(() => null)) as GeminiResponse | null;
        if (!res.ok) {
            console.error("Gemini error", res.status, data?.error?.message);
            return json({ error: "AI 응답을 받지 못했습니다." }, res.status === 429 ? 429 : 502);
        }

        const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
        const text = parts
            .filter((p) => !p.thought)
            .map((p) => p.text ?? "")
            .join("")
            .trim();
        if (!text) return json({ error: "AI가 답변을 만들지 못했습니다." }, 502);
        return json({ text });
    } catch (error) {
        console.error("Gemini request failed", error);
        return json({ error: "AI 서버에 연결하지 못했습니다." }, 502);
    }
}
