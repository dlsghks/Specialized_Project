// 우측 하단 플로팅 AI 라이드 어시스턴트
// 다른 코드에 영향을 주지 않도록 이 폴더 + styles/components/assistant 안에서만 동작합니다.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type SyntheticEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUp, ChevronDown, ChevronRight, Ellipsis, Plus, X } from "lucide-react";
import { gsap } from "gsap";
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

// 가로 카드 목록: 스크롤바 없이 마우스로 끌어서 넘기기 (터치는 브라우저 기본 스와이프 사용)
const DragScroll = ({ className, children }: { className: string; children: ReactNode }) => {
    const ref = useRef<HTMLUListElement>(null);
    const drag = useRef({ active: false, moved: false, x: 0, left: 0 });

    const onPointerDown = (e: ReactPointerEvent<HTMLUListElement>) => {
        if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
        drag.current = { active: true, moved: false, x: e.clientX, left: ref.current.scrollLeft };
    };
    const onPointerMove = (e: ReactPointerEvent<HTMLUListElement>) => {
        const d = drag.current;
        const el = ref.current;
        if (!d.active || !el) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) > 4) {
            d.moved = true;
            el.setPointerCapture(e.pointerId); // 카드 밖으로 나가도 계속 끌리도록
            el.dataset.dragging = "true";
        }
        if (d.moved) el.scrollLeft = d.left - dx;
    };
    const onPointerEnd = () => {
        drag.current.active = false;
        if (ref.current) delete ref.current.dataset.dragging;
    };
    // 끌어서 넘긴 직후의 클릭은 상품 이동으로 처리하지 않음
    const onClickCapture = (e: MouseEvent) => {
        if (!drag.current.moved) return;
        e.preventDefault();
        e.stopPropagation();
        drag.current.moved = false;
    };

    return (
        <ul
            ref={ref}
            className={className}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
        >
            {children}
        </ul>
    );
};

// 바이크 사진 배경 맞추기: 흰 배경 사진은 회색 칸에 섞이게(multiply), 이미 회색 배경인 사진은 그대로 둠
// (multiply를 회색 배경 사진에 쓰면 칸보다 어두운 네모 경계가 생김)
const matchPhotoBg = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1); // 왼쪽 위 모서리 색
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        if (Math.min(r, g, b) < 248) img.dataset.ownBg = "true";
    } catch {
        // 다른 도메인 사진은 색을 읽을 수 없음 → 기본(multiply) 유지
    }
};

// 말풍선: 문장이 자동 줄바꿈되면 CSS만으로는 박스 오른쪽에 빈 공간이 남으므로,
// 실제 글자 줄 중 가장 긴 줄 길이에 맞춰 박스 폭을 줄임
const Bubble = ({ text }: { text: string }) => {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const fit = () => {
            el.style.width = "";
            // 글자(텍스트 노드)만 재야 함: 문단(<p>) 상자는 항상 전체 폭이라 제외
            const rects: DOMRect[] = [];
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                range.selectNodeContents(node);
                rects.push(...[...range.getClientRects()].filter((r) => r.width > 0));
            }
            if (!rects.length) return;
            const scale = el.getBoundingClientRect().width / el.offsetWidth || 1; // 열리는 애니메이션(scale) 보정
            const text = (Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left))) / scale;
            const cs = getComputedStyle(el);
            const edge = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce(
                (sum, k) => sum + parseFloat(cs[k as "paddingLeft"]),
                0
            );
            const width = Math.ceil(text + edge + 1);
            if (width < el.offsetWidth) el.style.width = `${width}px`;
        };
        fit();
        document.fonts?.ready.then(fit); // 웹폰트가 늦게 로드되면 다시 맞춤
    }, [text]);
    return (
        <div ref={ref} className="ai-assistant__bubble">
            <RichText text={text} />
        </div>
    );
};

const Avatar = () => (
    <span className="ai-assistant__avatar">
        <img src={LOGO} alt="" />
    </span>
);

export const AiAssistant = () => {
    const [open, setOpen] = useState(false);
    const [showTop, setShowTop] = useState(() => window.scrollY > 400);
    const [actionsOpen, setActionsOpen] = useState(false);
    const launcherRef = useRef<HTMLButtonElement>(null);
    const actionRoot = useRef<HTMLDivElement>(null);
    const radialMenu = useRef<HTMLDivElement>(null);
    const radialAnimation = useRef<gsap.core.Timeline | null>(null);
    const radialOpen = showTop && actionsOpen && !open;

    useLayoutEffect(() => {
        const menu = radialMenu.current;
        if (!menu) return;
        const items = Array.from(menu.querySelectorAll("button"));
        const context = gsap.context(() => {
            gsap.set(items, { autoAlpha: 0, scale: 0.3 });
            radialAnimation.current = gsap.timeline({ paused: true }).to(items, {
                autoAlpha: 1,
                x: (index) => -96 * Math.cos((index === 0 ? 26 : 70) * Math.PI / 180),
                y: (index) => -96 * Math.sin((index === 0 ? 26 : 70) * Math.PI / 180),
                scale: 1,
                duration: 0.36,
                stagger: 0.065,
                ease: "back.out(1.45)",
            });
        }, menu);
        return () => {
            context.revert();
            radialAnimation.current = null;
        };
    }, []);

    useLayoutEffect(() => {
        const animation = radialAnimation.current;
        if (!animation) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            animation.progress(radialOpen ? 1 : 0).pause();
        } else if (radialOpen) animation.play();
        else animation.reverse();
    }, [radialOpen]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [typing, setTyping] = useState(false);
    const [flow, setFlow] = useState<Flow>(null);
    const [menuOpen, setMenuOpen] = useState(false); // 헤더 더보기(⋯) 메뉴
    const [confirmOpen, setConfirmOpen] = useState(false); // "새 대화 시작" 확인 팝업

    const { cart, orders } = useShop();
    const navigate = useNavigate();
    const { pathname, key } = useLocation();

    useEffect(() => {
        const update = () => {
            const belowFold = window.scrollY > 400;
            setShowTop(belowFold);
            if (!belowFold) setActionsOpen(false);
        };
        update();
        window.addEventListener("scroll", update, { passive: true });
        return () => window.removeEventListener("scroll", update);
    }, []);

    useLayoutEffect(() => { setActionsOpen(false); }, [key]);

    useEffect(() => {
        if (!actionsOpen) return;
        const dismiss = (event: PointerEvent) => {
            if (!actionRoot.current?.contains(event.target as Node)) setActionsOpen(false);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setActionsOpen(false);
            launcherRef.current?.focus();
        };
        document.addEventListener("pointerdown", dismiss);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("pointerdown", dismiss);
            document.removeEventListener("keydown", escape);
        };
    }, [actionsOpen]);

    const listRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const turn = useRef(0); // 진행 중인 답변 번호 (새 대화 시 이전 답변 무시용)
    const menuRef = useRef<HTMLDivElement>(null);

    // 새 메시지가 오면 맨 아래로
    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }, [messages, typing]);

    const closeAssistant = useCallback(() => {
        setOpen(false);
        setMenuOpen(false);
        setConfirmOpen(false);
    }, []);

    // 열릴 때 입력창 포커스, ESC로 닫기
    useEffect(() => {
        if (!open) return;
        inputRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAssistant();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, closeAssistant]);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    // 확인 팝업: 열리면 [취소]에 포커스, ESC는 팝업만 닫음
    const cancelRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!confirmOpen) return;
        cancelRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopImmediatePropagation();
                setConfirmOpen(false);
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [confirmOpen]);
    useEffect(() => {
        if (!menuOpen) return;
        const onDown = (e: PointerEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopImmediatePropagation(); // 메뉴만 닫고 대화창은 유지
                setMenuOpen(false);
            }
        };
        document.addEventListener("pointerdown", onDown);
        window.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            window.removeEventListener("keydown", onKey, true);
        };
    }, [menuOpen]);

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
        if (window.innerWidth < 600) closeAssistant();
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
        setMenuOpen(false);
        setConfirmOpen(false);
        inputRef.current?.focus();
    };

    // 메뉴의 "새 대화 시작": 대화가 있으면 확인 팝업, 없으면 바로 처음 화면
    const askReset = () => {
        setMenuOpen(false);
        if (messages.length === 0) return handleReset();
        setConfirmOpen(true);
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
                        <span className="ai-assistant__brand-avatar">
                            <img src={LOGO} alt="" />
                        </span>
                        <div>
                            <strong>AI 라이드 어시스턴트</strong>
                            <span>
                                <i /> 지금 바로 답변해드려요
                            </span>
                        </div>
                    </div>
                    <div className="ai-assistant__head-btns">
                        <div className="ai-assistant__more" ref={menuRef}>
                            <button
                                type="button"
                                className="more"
                                onClick={() => setMenuOpen((v) => !v)}
                                title="더보기"
                                aria-label="더보기"
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                            >
                                <Ellipsis size={20} strokeWidth={2.6} />
                            </button>
                            {menuOpen && (
                                <div className="ai-assistant__menu" role="menu">
                                    <button type="button" role="menuitem" onClick={askReset}>
                                        새 대화 시작
                                    </button>
                                </div>
                            )}
                        </div>
                        <button type="button" className="close" onClick={closeAssistant} title="닫기" aria-label="닫기">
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
                                            {a.label}
                                            <ChevronRight size={16} />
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
                                    <div className={`ai-assistant__content${m.sizeRec || m.products?.length ? " ai-assistant__content--wide" : ""}`}>
                                        {m.text && (
                                            <Bubble text={m.text} />
                                        )}

                                        {/* 추천 바이크 카드: 가장 추천하는 바이크 1대 */}
                                        {m.sizeRec && (() => {
                                            const rec = m.sizeRec;
                                            const best = rec.best;
                                            const body = (
                                                <>
                                                    {best?.image && (
                                                        <div className="photo">
                                                            <img src={best.image} alt={best.name} draggable={false} onLoad={matchPhotoBg} />
                                                            <span className="chip">best 추천</span>
                                                        </div>
                                                    )}
                                                    <div className="info">
                                                        <div className="model">
                                                            <strong>{rec.model || `${rec.category} 바이크`}</strong>
                                                            <p>{rec.tagline || "라이딩 스타일에 맞춘 추천 바이크"}</p>
                                                        </div>
                                                        <dl className="specs">
                                                            <div>
                                                                <dt>추천 사이즈</dt>
                                                                <dd className="accent">{rec.size}</dd>
                                                            </div>
                                                            <div>
                                                                <dt>권장 키</dt>
                                                                <dd>{rec.range ?? `${rec.height}cm`}</dd>
                                                            </div>
                                                            {typeof best?.price === "number" && (
                                                                <div className="price">
                                                                    <dt>시작가</dt>
                                                                    <dd>{formatWon(best.price)}</dd>
                                                                </div>
                                                            )}
                                                        </dl>
                                                    </div>
                                                </>
                                            );
                                            return best ? (
                                                <Link to={`/products/${best.id}`} className="ai-assistant__bike-card" onClick={closeOnMobile} draggable={false}>
                                                    {body}
                                                </Link>
                                            ) : (
                                                <div className="ai-assistant__bike-card">{body}</div>
                                            );
                                        })()}

                                        {/* 추천 바이크 미니 카드: 가로로 끌어서 넘겨 보기 */}
                                        {m.products && m.products.length > 0 && (
                                            <DragScroll className="ai-assistant__products">
                                                {m.products.map((p) => (
                                                    <li key={p.id}>
                                                        <Link to={`/products/${p.id}`} onClick={closeOnMobile} draggable={false}>
                                                            <span className="photo">
                                                                <img src={p.image} alt={p.name} loading="lazy" draggable={false} onLoad={matchPhotoBg} />
                                                            </span>
                                                            <span className="meta">
                                                                <span className="name">{p.name}</span>
                                                                {typeof p.price === "number" &&
                                                                    (p.listPrice && p.listPrice > p.price ? (
                                                                        // 할인=있음: 정가 취소선 / 할인율(레드) + 할인가
                                                                        <span className="price sale">
                                                                            <del>{formatWon(p.listPrice)}</del>
                                                                            <span className="now">
                                                                                <em>{Math.round((1 - p.price / p.listPrice) * 100)}%</em>
                                                                                {formatWon(p.price)}
                                                                            </span>
                                                                        </span>
                                                                    ) : (
                                                                        <span className="price">{formatWon(p.price)}</span>
                                                                    ))}
                                                            </span>
                                                        </Link>
                                                    </li>
                                                ))}
                                            </DragScroll>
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

                {/* 챗봇 · 확인 팝업 (뒷 배경을 누르면 취소) */}
                {confirmOpen && (
                    <div className="ai-assistant__confirm" onClick={(e) => e.target === e.currentTarget && setConfirmOpen(false)}>
                        <div className="ai-assistant__confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="ai-assistant-confirm-title" aria-describedby="ai-assistant-confirm-desc">
                            <strong id="ai-assistant-confirm-title">대화를 새로 시작할까요?</strong>
                            <p id="ai-assistant-confirm-desc">지금까지의 대화와 추천 결과가 사라져요.</p>
                            <div className="btns">
                                <button type="button" ref={cancelRef} className="cancel" onClick={() => setConfirmOpen(false)}>
                                    취소
                                </button>
                                <button type="button" className="ok" onClick={handleReset}>
                                    새로 시작
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <form className="ai-assistant__input" onSubmit={handleSubmit}>
                    <div className="ai-assistant__field">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="궁금한 점을 자유롭게 물어보세요"
                            maxLength={200}
                            aria-label="질문 입력"
                        />
                        <button type="submit" disabled={!input.trim() || typing} aria-label="보내기">
                            <ArrowUp size={16} strokeWidth={2.4} />
                        </button>
                    </div>
                    <p>AI 답변은 정확하지 않을 수 있어요. 중요한 정보는 매장에 확인해 주세요.</p>
                </form>
            </div>

            <div ref={actionRoot}>
                <button
                    ref={launcherRef}
                    type="button"
                    className="ai-assistant__launcher"
                    onClick={() => {
                        if (open) closeAssistant();
                        else if (showTop) setActionsOpen((current) => !current);
                        else setOpen(true);
                    }}
                    aria-label={open ? "AI 어시스턴트 닫기" : showTop ? (actionsOpen ? "빠른 메뉴 닫기" : "빠른 메뉴 열기") : "AI 어시스턴트 열기"}
                    aria-expanded={open || actionsOpen}
                    aria-controls={!open && showTop ? "assistant-quick-actions" : undefined}
                >
                    {showTop && !open
                        ? <Plus size={24} className="ai-assistant__radial-toggle" aria-hidden="true" />
                        : <>
                            <span className="label" aria-hidden="true">AI 상담</span>
                            <img src={LOGO} alt="" className="logo" />
                            <ChevronDown size={24} className="close" aria-hidden="true" />
                        </>}
                </button>
                <div ref={radialMenu} className="ai-assistant__floating-menu" id="assistant-quick-actions" role="group" aria-label="빠른 메뉴" aria-hidden={!radialOpen} inert={!radialOpen}>
                        <button type="button" onClick={() => { setActionsOpen(false); setOpen(true); }}>
                            <img src={LOGO} alt="" width={18} height={18} />
                            <span className="ai-assistant__action-label">AI 상담</span>
                        </button>
                        <button className="ai-assistant__top-action" type="button" onClick={() => {
                            setActionsOpen(false);
                            launcherRef.current?.focus({ preventScroll: true });
                            window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
                        }}>
                            <img className="ai-assistant__top-icon" src={`${import.meta.env.BASE_URL}images/icons/scroll-top.png`} alt="" width={80} height={80} />
                            <span className="ai-assistant__action-label">맨 위로</span>
                        </button>
                </div>
            </div>
        </div>
    );
};
