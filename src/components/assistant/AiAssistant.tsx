// 우측 하단 플로팅 AI 라이드 어시스턴트
// 다른 코드에 영향을 주지 않도록 이 폴더 + styles/components/assistant 안에서만 동작합니다.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, RotateCcw, Search, SendHorizontal, X } from "lucide-react";
import { useShop } from "../../data/commerce";
import { formatWon, getReply, quickActions, type BotMessage, type ChatAction, type ChatMessage, type Flow } from "./assistantBrain";
import { askAi } from "./aiClient";
import "../../styles/components/assistant/AiAssistant.scss";

const LOGO = `${import.meta.env.BASE_URL}images/assistant/specialized-s.png`;

// 메시지 고유 id (상태 업데이트 함수 밖에서 만들어 StrictMode에서도 중복되지 않게)
let seq = 0;
const newId = () => Date.now() * 1000 + (seq++ % 1000);

// **굵게** 와 줄바꿈만 지원하는 간단한 텍스트 렌더러
const RichText = ({ text }: { text: string }) => (
    <>
        {text.split("\n").map((line, i) => (
            <p key={i}>
                {line.split(/(\*\*[^*]+\*\*)/g).map((part, j): ReactNode =>
                    part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part
                )}
            </p>
        ))}
    </>
);

const Avatar = () => (
    <span className="ai-assistant__avatar">
        <img src={LOGO} alt="" />
    </span>
);

export const AiAssistant = () => {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [typing, setTyping] = useState(false);
    const [flow, setFlow] = useState<Flow>(null);
    const [unread, setUnread] = useState(true);

    const { cart, orders } = useShop();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const listRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const turn = useRef(0); // 진행 중인 답변 번호 (새 대화 시 이전 답변 무시용)

    // 새 메시지가 오면 맨 아래로
    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [messages, typing]);

    // 열릴 때 입력창 포커스, ESC로 닫기
    useEffect(() => {
        if (!open) return;
        inputRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const send = (text: string) => {
        const q = text.trim();
        if (!q || typing) return;
        const userMsg: ChatMessage = { id: newId(), from: "user", text: q };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setTyping(true);
        const reply = getReply(q, { cart, orders, flow });
        const myTurn = ++turn.current;
        const finish = (replies: BotMessage[], nextFlow: Flow) => {
            if (myTurn !== turn.current) return; // 그 사이 새 대화를 눌렀으면 버림
            const botMsgs: ChatMessage[] = replies.map((m) => ({ ...m, id: newId(), from: "bot" }));
            setMessages((prev) => [...prev, ...botMsgs]);
            setFlow(nextFlow);
            setTyping(false);
        };

        // 규칙으로 답할 수 없는 질문은 Gemini에게 묻고, 실패하면 규칙 기반 안내로 대신 답함
        if (reply.unknown) {
            askAi(messages, q)
                .then((text) => finish([{ text }], null))
                .catch((error) => {
                    console.warn("[AI 어시스턴트]", error);
                    finish(reply.messages, reply.flow);
                });
            return;
        }

        // 실제 AI처럼 잠깐 입력 중 표시 후 답변
        timer.current = window.setTimeout(() => finish(reply.messages, reply.flow), 500 + Math.min(q.length * 20, 600));
    };

    const closeOnMobile = () => {
        if (window.innerWidth < 600) setOpen(false);
    };

    const runAction = (a: ChatAction) => {
        if (a.kind === "say") return send(a.value);
        navigate(a.value, { state: a.value === "/bike-finder" ? { returnViaHistory: true } : undefined });
        closeOnMobile();
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        send(input);
    };

    const handleReset = () => {
        window.clearTimeout(timer.current);
        turn.current++;
        setMessages([]);
        setFlow(null);
        setTyping(false);
    };

    const isEmpty = messages.length === 0;
    const lastBotId = [...messages].reverse().find((m) => m.from === "bot")?.id;
    // 바이크 파인더처럼 헤더/푸터 없는 전용 화면에서도 동작
    const page = pathname.split("/")[1] || "home";

    return (
        <div className="ai-assistant" data-open={open} data-page={page}>
            {/* ===== 대화창 ===== */}
            <div className="ai-assistant__window" role="dialog" aria-label="AI 라이드 어시스턴트" aria-hidden={!open}>
                <div className="ai-assistant__head">
                    <div className="ai-assistant__brand">
                        <img src={LOGO} alt="" />
                        <div>
                            <strong>AI 라이드 어시스턴트</strong>
                            <span>
                                <i /> 지금 바로 답변해드려요
                            </span>
                        </div>
                    </div>
                    <div className="ai-assistant__head-btns">
                        {!isEmpty && (
                            <button type="button" onClick={handleReset} title="새 대화" aria-label="새 대화">
                                <RotateCcw size={18} />
                            </button>
                        )}
                        <button type="button" onClick={() => setOpen(false)} title="닫기" aria-label="닫기">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="ai-assistant__body" ref={listRef}>
                    {isEmpty ? (
                        <div className="ai-assistant__welcome">
                            <div className="ai-assistant__logo-ring">
                                <img src={LOGO} alt="Specialized" />
                            </div>
                            <h3>
                                바이크 추천부터 사이즈, 주문까지
                                <br />
                                편하게 물어보세요
                            </h3>
                            <p>스페셜라이즈드 AI가 나에게 맞는 라이딩을 찾아드려요.</p>
                            <ul className="ai-assistant__suggest">
                                {quickActions.map((a) => (
                                    <li key={a.label}>
                                        <button type="button" onClick={() => runAction(a)}>
                                            <Search size={16} />
                                            {a.label}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <ul className="ai-assistant__messages">
                            {messages.map((m) => (
                                <li key={m.id} className={`ai-assistant__msg ai-assistant__msg--${m.from}`}>
                                    {m.from === "bot" && <Avatar />}
                                    <div className="ai-assistant__content">
                                        {m.text && (
                                            <div className="ai-assistant__bubble">
                                                <RichText text={m.text} />
                                            </div>
                                        )}

                                        {m.sizeRec && (
                                            <div className="ai-assistant__size-card">
                                                <img src={LOGO} alt="" className="mark" />
                                                <span className="eyebrow">AI 추천</span>
                                                <strong>{m.sizeRec.model || `${m.sizeRec.category} 바이크`}</strong>
                                                <p className="tagline">{m.sizeRec.tagline || "라이딩 스타일에 맞춘 추천 바이크"}</p>
                                                <dl>
                                                    <div>
                                                        <dt>키</dt>
                                                        <dd>{m.sizeRec.height}cm</dd>
                                                    </div>
                                                    <div>
                                                        <dt>권장 사이즈</dt>
                                                        <dd>{m.sizeRec.size}</dd>
                                                    </div>
                                                    <div>
                                                        <dt>추천 방법</dt>
                                                        <dd>매장 피팅</dd>
                                                    </div>
                                                </dl>
                                            </div>
                                        )}

                                        {m.products && m.products.length > 0 && (
                                            <ul className="ai-assistant__products">
                                                {m.products.map((p) => (
                                                    <li key={p.id}>
                                                        <Link to={`/products/${p.id}`} onClick={closeOnMobile}>
                                                            <img src={p.image} alt={p.name} loading="lazy" />
                                                            <span className="name">{p.name}</span>
                                                            {typeof p.price === "number" && (
                                                                <span className="price">
                                                                    {formatWon(p.price)}
                                                                    {p.listPrice && p.listPrice > p.price && <del>{formatWon(p.listPrice)}</del>}
                                                                </span>
                                                            )}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {m.orders && (
                                            <ul className="ai-assistant__orders">
                                                {m.orders.map((o) => (
                                                    <li key={o.id}>
                                                        <Link to={`/mypage/orders/${o.id}`} onClick={closeOnMobile}>
                                                            {o.items[0]?.image ? <img src={o.items[0].image} alt="" /> : <span className="thumb" />}
                                                            <div>
                                                                <strong>
                                                                    {o.items[0]?.name}
                                                                    {o.items.length > 1 && ` 외 ${o.items.length - 1}건`}
                                                                </strong>
                                                                <span>{new Date(o.date).toLocaleDateString("ko-KR")}</span>
                                                            </div>
                                                            <em>{formatWon(o.totals.total)}</em>
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {/* 버튼은 가장 최근 답변에서만 보여야 대화 흐름이 꼬이지 않음 */}
                                        {m.actions && m.id === lastBotId && !typing && (
                                            <div className="ai-assistant__actions">
                                                {m.actions.map((a) => (
                                                    <button key={a.label} type="button" data-primary={a.kind === "link"} onClick={() => runAction(a)}>
                                                        {a.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </li>
                            ))}
                            {typing && (
                                <li className="ai-assistant__msg ai-assistant__msg--bot">
                                    <Avatar />
                                    <div className="ai-assistant__content">
                                        <div className="ai-assistant__bubble ai-assistant__typing" aria-label="답변 작성 중">
                                            <i />
                                            <i />
                                            <i />
                                        </div>
                                    </div>
                                </li>
                            )}
                        </ul>
                    )}
                </div>

                <form className="ai-assistant__input" onSubmit={handleSubmit}>
                    <div className="ai-assistant__field">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="자유롭게 궁금한 점을 물어보세요."
                            maxLength={200}
                            aria-label="질문 입력"
                        />
                        <button type="submit" disabled={!input.trim() || typing} aria-label="보내기">
                            <SendHorizontal size={18} />
                        </button>
                    </div>
                    <p>AI 어시스턴트는 실수를 할 수 있습니다. 중요한 정보는 매장에 확인해주세요.</p>
                </form>
            </div>

            {/* ===== 런처 버튼 ===== */}
            <button
                type="button"
                className="ai-assistant__launcher"
                onClick={() => { if (!open) setUnread(false); setOpen(!open); }}
                aria-label={open ? "AI 어시스턴트 닫기" : "AI 어시스턴트 열기"}
                aria-expanded={open}
            >
                <span className="ai-assistant__launcher-icon">
                    <img src={LOGO} alt="" className="logo" />
                    <ChevronDown size={24} className="close" />
                </span>
                <span className="label">AI 상담</span>
                {unread && !open && <span className="badge">1</span>}
            </button>
        </div>
    );
};
