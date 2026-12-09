// AI 어시스턴트 응답 로직 (규칙 기반 데모)
// 실제 LLM(Claude API 등)을 붙일 때는 getReply 를 "서버에 질문을 보내고 답을 받는 함수"로 바꾸면 됩니다.
// API 키는 프론트엔드 코드에 넣지 말고 서버(Firebase Functions 등)에 두세요.
// 팀 데이터(products, commerce)는 읽기만 하고 수정하지 않습니다.
import { bikes, equipment, saleProducts } from "../../data/products";
import type { Product } from "../../data/productTypes";
import type { CartItem, Order } from "../../data/commerce";

export interface ChatAction {
    label: string;
    // say: 사용자가 말한 것처럼 전송 / link: 페이지 이동
    kind: "say" | "link";
    value: string;
}

export interface SizeRec {
    category: string;
    model: string; // 추천 모델명 (예: TARMAC)
    tagline: string; // 한 줄 설명
    size: string; // 권장 사이즈
    height: number; // 입력한 키
    range: string; // 그 사이즈의 권장 키 범위 (예: 169–175cm)
    best?: Product; // 가장 추천하는 바이크 (상품 카드)
}

export interface ChatMessage {
    id: number;
    from: "bot" | "user";
    text?: string;
    products?: Product[];
    orders?: Order[];
    sizeRec?: SizeRec;
    actions?: ChatAction[];
}

// 여러 턴에 걸친 대화 상태
export type Flow = null | { type: "bike"; category?: string } | { type: "size" };

export interface BrainContext {
    cart: readonly CartItem[];
    orders: readonly Order[];
    flow: Flow;
}

export type BotMessage = Omit<ChatMessage, "id" | "from">;

export const formatWon = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export const quickActions: ChatAction[] = [
    { label: "나에게 맞는 바이크 추천", kind: "say", value: "나에게 맞는 바이크 추천해줘" },
    { label: "할인 중인 상품 보기", kind: "say", value: "할인 상품 보여줘" },
    { label: "최근 주문 확인하기", kind: "say", value: "최근 주문 확인" },
    { label: "매장 시승 예약", kind: "say", value: "시승 예약하고 싶어" },
];

// 라이딩 스타일 → 팀 상품 데이터의 category 값
const styles = [
    { label: "🏁 로드 · 레이스", category: "로드", words: ["로드", "레이스", "빠른", "속도", "대회", "타막", "tarmac", "에토스", "루베"] },
    { label: "⛰️ 산악 · MTB", category: "산악", words: ["산악", "mtb", "엠티비", "산", "트레일", "스텀프", "스텀프점퍼"] },
    { label: "🌾 그래블", category: "그래블", words: ["그래블", "비포장", "자갈", "크럭스", "crux", "디버지"] },
    { label: "🏙️ 출퇴근 · 피트니스", category: "액티브", words: ["액티브", "출퇴근", "피트니스", "도심", "통근", "운동", "입문"] },
    { label: "🧒 아이용", category: "아동용", words: ["아동", "아이", "어린이", "키즈", "kids"] },
];
const styleActions: ChatAction[] = styles.map((s) => ({ label: s.label, kind: "say", value: s.category }));

const heightActions: ChatAction[] = ["160cm", "170cm", "175cm", "180cm", "185cm"].map((h) => ({ label: h, kind: "say", value: h }));

const has = (text: string, ...words: string[]) => words.some((w) => text.includes(w));
const pickCategory = (t: string) => styles.find((s) => s.words.some((w) => t.includes(w)) || t === s.category)?.category;
const pickHeight = (t: string) => {
    const m = t.match(/(1[2-9]\d|20\d)\s*(cm|센티)?/);
    return m ? Number(m[1]) : undefined;
};

// 일반적인 권장 사이즈표 (정확한 사이즈는 매장 피팅 권장)
// [사이즈, 권장 키 최소, 최대]
const roadChart: [string, number, number][] = [["49", 150, 162], ["52", 163, 168], ["54", 169, 175], ["56", 176, 181], ["58", 182, 195]];
const mtbChart: [string, number, number][] = [["S1", 145, 159], ["S2", 160, 167], ["S3", 168, 175], ["S4", 176, 183], ["S5", 184, 191], ["S6", 192, 205]];
const fromChart = (chart: [string, number, number][], h: number) => chart.find(([, , max]) => h <= max) ?? chart[chart.length - 1];
const roadSize = (h: number) => fromChart(roadChart, h)[0];
const mtbSize = (h: number) => fromChart(mtbChart, h)[0];

// 카테고리별 한 줄 설명
const taglines: Record<string, string> = {
    로드: "빠르고 가벼운 퍼포먼스 로드 바이크",
    산악: "트레일을 자유롭게 누비는 산악 바이크",
    그래블: "포장도로와 비포장을 넘나드는 그래블 바이크",
    액티브: "출퇴근과 피트니스에 딱 맞는 데일리 바이크",
};

// 상품명에서 시리즈 이름만 뽑기 (예: "S-Works Tarmac SL9" → "TARMAC")
const seriesName = (p: Product) => p.name.replace(/^s-works\s+/i, "").split(/\s+/)[0].toUpperCase();

const makeSizeRec = (category: string, h: number, list: readonly Product[]): SizeRec => {
    const [size, min, max] = fromChart(category === "산악" ? mtbChart : roadChart, h);
    return {
        category,
        model: list[0] ? seriesName(list[0]) : category,
        tagline: taglines[category] ?? `${category} 바이크`,
        size,
        height: h,
        range: `${min}–${max}cm`,
        best: list[0],
    };
};

const withPhoto = (list: readonly Product[]) => list.filter((p) => p.image && typeof p.price === "number");
const bikesIn = (category: string) => withPhoto(bikes.filter((b) => b.category === category)).slice(0, 4);

// AI(Gemini)에게 참고용으로 보낼 상품 목록 (이름 / 카테고리 / 가격) - 바이크 + 장비(타이어, 헬멧 등)
const catalogLine = (p: Product) =>
    `${p.name} | ${p.category} | ${formatWon(p.price as number)}${p.listPrice && p.listPrice > (p.price as number) ? ` (정가 ${formatWon(p.listPrice)})` : ""}`;
export const catalogText = () =>
    [
        "[바이크]",
        ...withPhoto(bikes).map(catalogLine),
        "[장비·부품]",
        ...equipment.filter((p) => typeof p.price === "number").map(catalogLine),
    ].join("\n");

// 장비·부품 관련 단어 → 바이크 추천 규칙보다 먼저 AI에게 넘김
const gearWords = [
    "타이어", "튜브", "헬멧", "휠", "안장", "새들", "페달", "클릿", "신발", "슈즈", "의류", "저지", "빕", "장갑", "글러브",
    "라이트", "물병", "케이지", "펌프", "가방", "공구", "부품", "장비", "용품", "액세서리", "악세서리", "그립", "핸들바", "체인", "선글라스", "고글",
];

// 규칙으로 답할 수 없을 때의 응답 (AI 연결이 실패하면 이 안내가 그대로 나옴)
const unknownReply = (): { messages: BotMessage[]; flow: Flow; unknown: true } => ({
    flow: null,
    unknown: true,
    messages: [{ text: "죄송해요, 아직 그 질문은 잘 모르겠어요 😅\n아래 메뉴에서 골라주시면 바로 도와드릴게요.", actions: quickActions }],
});

// unknown: 규칙으로 답할 수 없는 질문 → 화면에서 AI에게 넘김
export const getReply = (input: string, ctx: BrainContext): { messages: BotMessage[]; flow: Flow; unknown?: boolean } => {
    const t = input.trim().toLowerCase();

    // ----- 장비 질문: 진행 중인 흐름이 있어도 AI가 답함 -----
    if (has(t, ...gearWords)) return unknownReply();

    // ----- 진행 중: 바이크 추천 -----
    if (ctx.flow?.type === "bike") {
        const category = ctx.flow.category ?? pickCategory(t);
        if (!category) {
            return { flow: ctx.flow, messages: [{ text: "어떤 라이딩을 주로 하실 예정인가요? 아래에서 골라주세요.", actions: styleActions }] };
        }
        const list = bikesIn(category);
        // 아동용은 키 대신 바로 추천
        if (category === "아동용") {
            return {
                flow: null,
                messages: [
                    { text: "아이에게 맞는 바이크를 골라봤어요. 아이 키와 나이에 맞춰 매장에서 꼭 확인해보세요.", products: list },
                    { actions: [{ label: "매장 찾기", kind: "link", value: "/dealers" }, { label: "다른 스타일 추천", kind: "say", value: "나에게 맞는 바이크 추천해줘" }] },
                ],
            };
        }
        const height = pickHeight(t);
        if (!height) {
            return {
                flow: { type: "bike", category },
                messages: [{ text: "좋아요! 사이즈 추천을 위해 키를 알려주세요. (예: 172cm)", actions: heightActions }],
            };
        }
        const shown = list.length ? list : withPhoto(bikes).slice(0, 4);
        return {
            flow: null,
            messages: [
                // 가장 추천하는 바이크는 큰 카드, 나머지는 아래 가로로 넘겨 보는 미니 카드
                {
                    text: `키 ${height}cm 라이더에게 맞는 **${category}** 바이크를 골라봤어요.`,
                    sizeRec: makeSizeRec(category, height, shown),
                    products: shown.slice(1),
                },
                {
                    text: "더 자세히 비교하거나, 3D로 직접 꾸며보고, 매장에서 시승해보세요.",
                    actions: [
                        { label: "3D 커스터마이즈", kind: "link", value: "/customize" },
                        { label: "바이크 파인더", kind: "link", value: "/bike-finder" },
                        { label: "시승 예약", kind: "link", value: `/dealers/reserve?${new URLSearchParams({ model: shown[0].id })}` },
                    ],
                },
            ],
        };
    }

    // ----- 진행 중: 사이즈 문의 -----
    if (ctx.flow?.type === "size") {
        const height = pickHeight(t);
        if (height) {
            return {
                flow: null,
                messages: [
                    {
                        text: `키 ${height}cm 기준 권장 사이즈는 로드 **${roadSize(height)}**, 산악 **${mtbSize(height)}** 입니다.\n다리 길이와 유연성에 따라 달라질 수 있어 매장 피팅을 함께 추천드려요.`,
                        actions: [
                            { label: "시승·피팅 예약", kind: "link", value: "/dealers/reserve" },
                            { label: "바이크 추천받기", kind: "say", value: "나에게 맞는 바이크 추천해줘" },
                        ],
                    },
                ],
            };
        }
        return { flow: ctx.flow, messages: [{ text: "키를 숫자로 알려주세요. (예: 175cm)", actions: heightActions }] };
    }

    // ----- 새 질문 -----
    if (has(t, "안녕", "hello", "hi", "하이")) {
        return { flow: null, messages: [{ text: "안녕하세요! 무엇을 도와드릴까요?", actions: quickActions }] };
    }

    // 바이크 추천: "바이크/자전거"가 있거나, "추천/골라" + 라이딩 스타일(로드, 산악 등)이 함께 있을 때만
    // ("추천"만 있는 질문은 AI가 답함)
    const category = pickCategory(t);
    if (has(t, "바이크", "자전거") || (has(t, "추천", "골라") && category)) {
        if (category) return getReply(input, { ...ctx, flow: { type: "bike", category } });
        return { flow: { type: "bike" }, messages: [{ text: "딱 맞는 바이크를 찾아드릴게요! 🚴\n어떤 라이딩을 주로 하실 예정인가요?", actions: styleActions }] };
    }

    if (has(t, "사이즈", "치수", "키가", "프레임 크기")) {
        if (pickHeight(t)) return getReply(input, { ...ctx, flow: { type: "size" } });
        return { flow: { type: "size" }, messages: [{ text: "키를 알려주시면 권장 프레임 사이즈를 알려드릴게요.", actions: heightActions }] };
    }

    if (has(t, "할인", "세일", "sale", "특가")) {
        const list = withPhoto(saleProducts).slice(0, 6);
        return {
            flow: null,
            messages: list.length
                ? [{ text: "지금 할인 중인 상품이에요 🔥", products: list }, { actions: [{ label: "할인 상품 보기", kind: "link", value: "/products?type=sale" }] }]
                : [{ text: "지금은 할인 중인 상품이 없어요.", actions: [{ label: "전체 상품 보기", kind: "link", value: "/products" }] }],
        };
    }

    if (has(t, "인기", "베스트", "많이 팔", "신상")) {
        return { flow: null, messages: [{ text: "많이 찾는 바이크예요.", products: withPhoto(bikes).slice(0, 6) }] };
    }

    if (has(t, "주문", "배송", "구매내역", "결제")) {
        if (ctx.orders.length === 0) {
            return { flow: null, messages: [{ text: "아직 주문 내역이 없어요. 마음에 드는 바이크를 찾아볼까요?", actions: [quickActions[0], quickActions[1]] }] };
        }
        const recent = [...ctx.orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
        return { flow: null, messages: [{ text: "최근 주문 내역이에요.", orders: recent, actions: [{ label: "마이페이지", kind: "link", value: "/mypage" }] }] };
    }

    if (has(t, "장바구니", "카트")) {
        const count = ctx.cart.reduce((sum, item) => sum + item.quantity, 0);
        return {
            flow: null,
            messages: [{ text: count ? `장바구니에 상품 ${count}개가 담겨 있어요.` : "장바구니가 비어 있어요.", actions: [{ label: "장바구니 보기", kind: "link", value: "/cart" }] }],
        };
    }

    if (has(t, "시승", "피팅", "예약")) {
        return {
            flow: null,
            messages: [
                {
                    text: "가까운 스페셜라이즈드 매장에서 **시승**과 **바이크 피팅**을 예약할 수 있어요.\n원하는 매장과 날짜를 골라 바로 예약해보세요.",
                    actions: [
                        { label: "시승 예약하기", kind: "link", value: "/dealers/reserve" },
                        { label: "매장 찾기", kind: "link", value: "/dealers" },
                    ],
                },
            ],
        };
    }

    if (has(t, "매장", "대리점", "딜러", "위치", "어디")) {
        return { flow: null, messages: [{ text: "가까운 매장을 지도에서 찾아보세요.", actions: [{ label: "매장 찾기", kind: "link", value: "/dealers" }] }] };
    }

    if (has(t, "3d", "커스텀", "커스터마이즈", "컬러", "색상", "꾸미")) {
        return { flow: null, messages: [{ text: "3D 커스터마이즈에서 프레임 컬러와 부품을 직접 조합해볼 수 있어요.", actions: [{ label: "3D 커스터마이즈", kind: "link", value: "/customize" }] }] };
    }

    if (has(t, "비교")) {
        return { flow: null, messages: [{ text: "상품 목록에서 비교할 바이크를 선택하면 한눈에 비교할 수 있어요.", actions: [{ label: "상품 보러가기", kind: "link", value: "/products" }] }] };
    }

    if (has(t, "후기", "리뷰", "커뮤니티")) {
        return { flow: null, messages: [{ text: "라이더들의 후기와 스토리를 커뮤니티에서 확인해보세요.", actions: [{ label: "커뮤니티", kind: "link", value: "/community" }] }] };
    }

    if (has(t, "고객", "문의", "a/s", "에이에스", "환불", "교환", "반품")) {
        return { flow: null, messages: [{ text: "교환·반품·A/S 관련 문의는 고객지원에서 도와드려요.", actions: [{ label: "고객지원", kind: "link", value: "/support" }] }] };
    }

    if (has(t, "고마", "감사", "땡큐", "thanks")) {
        return { flow: null, messages: [{ text: "도움이 되어 기뻐요! 즐거운 라이딩 되세요 🚴‍♀️" }] };
    }

    return unknownReply();
};
