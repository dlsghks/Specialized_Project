import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, RotateCcw, Tag, X } from "lucide-react";
import { getAccountUser, saveAccountEntry } from "../../data/accountActivity";
import { bikes, formatProductPrice } from "../../data/products";
import "../../styles/pages/BikeFinder.scss";

type Option = { label: string; detail?: string; tag?: string }; // tag: 추천 결과 답변 칩 문구
type Question = { title: string; detail: string; options: Option[] };
type Screen = "questions" | "result" | "size" | "compare" | "ride";

const questions = {
    rider: {
        title: "누구를 위한 자전거인가요?",
        detail: "라이더에 맞는 질문을 보여드릴게요.",
        options: [
            { label: "나를 위한 자전거", detail: "내 라이딩에 맞는 자전거를 찾아요." },
            { label: "아이를 위한 자전거", detail: "아이의 성장과 주행 경험에 맞춰 찾아요." },
        ],
    },
    terrain: {
        title: "주로 어디를 달리나요?",
        detail: "가장 자주 달리는 길을 하나 골라 주세요.",
        options: [
            { label: "포장도로", detail: "한강 자전거길이나 국도를 달려요." },
            { label: "그래블·비포장", detail: "자갈길과 흙길을 오가요." },
            { label: "산·트레일", detail: "오르내림과 굴곡이 있는 산길을 달려요." },
            { label: "도심·출퇴근", detail: "출퇴근이나 동네 이동에 활용해요." },
        ],
    },
    road: {
        title: "포장도로에서 어떻게 타고 싶나요?",
        detail: "자전거를 탈 때 가장 중요하게 생각하는 것을 골라 주세요.",
        options: [
            { label: "빠르게", detail: "속도를 높이거나 기록을 줄이고 싶어요." },
            { label: "오래 편하게", detail: "오랜 시간 편안한 자세로 달리고 싶어요." },
            { label: "입문 운동", detail: "가볍게 운동하며 로드 라이딩을 시작해요." },
        ],
    },
    gravel: {
        title: "비포장길에서 어떻게 타고 싶나요?",
        detail: "자주 타게 될 코스를 떠올려 보세요.",
        options: [
            { label: "그래블 레이스", detail: "자갈길에서도 속도와 기록을 우선해요." },
            { label: "모험·바이크패킹", detail: "짐을 싣고 먼 길을 탐험하고 싶어요." },
        ],
    },
    trail: {
        title: "산길에서 어떤 코스를 즐기나요?",
        detail: "가장 자주 타는 코스에 맞춰 골라 주세요.",
        options: [
            { label: "크로스컨트리", detail: "오르막과 평지를 빠르게 오가요." },
            { label: "트레일", detail: "오르막과 내리막을 두루 즐겨요." },
            { label: "다운힐", detail: "가파르고 기술적인 내리막을 즐겨요." },
        ],
    },
    city: {
        title: "도심에서 자전거를 어떻게 쓰나요?",
        detail: "가장 자주 이용할 상황을 골라 주세요.",
        options: [
            { label: "출퇴근·통학", detail: "매일 일정한 거리를 이동해요." },
            { label: "동네 이동·가벼운 운동", detail: "가까운 곳을 오가거나 여유 있게 달려요." },
        ],
    },
    assist: {
        title: "전기 어시스트가 필요한가요?",
        detail: "오르막이나 긴 거리에서 모터의 도움을 받을 수 있어요.",
        options: [
            { label: "필요해요", detail: "페달을 밟을 때 모터의 도움을 받고 싶어요.", tag: "전기 어시스트 필요" },
            { label: "필요 없어요", detail: "내 힘으로 달리는 일반 자전거를 원해요.", tag: "전기 어시스트 없음" },
            { label: "둘 다 보고 싶어요", detail: "일반 자전거와 전기자전거를 비교하고 싶어요.", tag: "일반·전기 모두 보기" },
        ],
    },
    age: {
        title: "라이더는 몇 살인가요?",
        detail: "나이를 기준으로 살펴본 뒤, 키로 더 정확한 사이즈를 확인할 수 있어요.",
        options: [
            { label: "2–5세", detail: "균형을 익히거나 첫 페달을 밟아요." },
            { label: "6–9세", detail: "혼자서 페달을 밟고 더 멀리 달려요." },
            { label: "10세 이상", detail: "더 큰 휠과 다양한 코스에 도전해요." },
        ],
    },
    budget: {
        title: "어느 정도 예산을 생각하고 있나요?",
        detail: "자전거 본체 기준으로 가장 가까운 가격대를 골라 주세요.",
        options: [
            { label: "20만–49만 9,999원", detail: "₩200,000–₩499,999" },
            { label: "50만–99만 9,999원", detail: "₩500,000–₩999,999" },
            { label: "100만–250만 원", detail: "₩1,000,000–₩2,500,000" },
            { label: "250만–500만 원", detail: "₩2,500,000–₩5,000,000" },
            { label: "500만–1,000만 원", detail: "₩5,000,000–₩10,000,000" },
            { label: "1,000만 원 이상", detail: "₩10,000,000 이상" },
        ],
    },
} satisfies Record<string, Question>;

type QuestionId = keyof typeof questions;
type Answers = Partial<Record<QuestionId, number>>;
const terrainQuestions = ["road", "gravel", "trail", "city"] as const;

const budgetLimits = [499_999, 999_999, 2_499_999, 4_999_999, 9_999_999, Infinity];

const images = `${import.meta.env.BASE_URL}images/`;
const backgrounds: Record<QuestionId, string> = {
    rider: "bike-finder/backgrounds/q1-rider.webp",
    terrain: "bike-finder/backgrounds/q2-terrain.webp",
    road: "bike-finder/backgrounds/q3-road.webp",
    gravel: "bike-finder/backgrounds/q3-gravel.webp",
    trail: "bike-finder/backgrounds/q3-trail.webp",
    city: "bike-finder/backgrounds/q3-city.webp",
    assist: "bike-finder/backgrounds/q4-assist.webp",
    age: "bike-finder/backgrounds/kids-age.webp",
    budget: "bike-finder/backgrounds/q5-budget.webp",
};
// 아이용 예산 화면은 선택지는 같고 배경·설명만 다름
const kidsBudgetBackground = "bike-finder/backgrounds/kids-budget.webp";
// 추천 결과 배경 (시안 전달된 결과만, 나머지는 질문 배경 사용)
const resultBackgrounds: Partial<Record<QuestionId, string>> = {
    road: "bike-finder/backgrounds/result-road.webp",
};
const kidsResultBackground = "bike-finder/backgrounds/result-kids.webp";
const categoryNames: Record<string, string> = { 액티브: "시티" };
const kidsBudgetDetail = "아이의 첫 자전거나 다음 자전거에 쓸 가격대를 골라 주세요.";

function getRecommendation(answers: Answers) {
    if (answers.rider === 1) {
        if (answers.age === 0) return { id: "hotwalk", type: "아동용", name: "Hotwalk", reason: "가볍게 균형 잡기를 연습하는 아이에게 어울려요." };
        if (answers.age === 2) return { id: "jett-24", type: "아동용", name: "Jett 24", reason: "더 큰 휠이 필요한 어린이 라이더에게 어울려요." };
        return { id: "jett-20", type: "아동용", name: "Jett 20", reason: "페달 주행에 익숙해지는 아이에게 살펴볼 만한 20인치 모델이에요. 실제 사이즈는 아이의 키에 맞춰 확인해 주세요." };
    }
    if (answers.assist === 0) return { id: "turbo-vado", type: "액티브 전기 자전거", name: "Turbo Vado SL 2 4.0", reason: "전기 어시스트가 필요한 일상 주행에 어울려요." };
    if (answers.terrain === 1) return answers.gravel === 0
        ? { id: "4294829", type: "그래블 레이스", name: "Crux 5 S-Level", reason: "그래블과 비포장을 빠르게 달리는 라이딩에 어울려요." }
        : { id: "4223512", type: "그래블 어드벤처", name: "Diverge 4 Comp Alloy", reason: "비포장길 탐험과 장거리 그래블 라이딩에 어울려요." };
    if (answers.terrain === 2) return answers.trail === 2
        ? { id: "4293955", type: "산악 다운힐", name: "S-Works Demo 11", reason: "가파르고 거친 다운힐 코스를 위한 자전거예요." }
        : answers.trail === 0
            ? { id: "4263610", type: "산악 크로스컨트리", name: "Rockhopper Comp", reason: "크로스컨트리 코스에 어울려요." }
            : { id: "stumpjumper", type: "산악 트레일", name: "Stumpjumper 15 EVO Alloy", reason: "기복이 큰 트레일에 어울려요." };
    if (answers.terrain === 3) return { id: "sirrus-x", type: "액티브 피트니스", name: "Sirrus X 3.0", reason: "출퇴근과 일상 주행에 어울려요." };
    if (answers.road === 0) return { id: "4293533", type: "로드 레이스", name: "Tarmac SL9", reason: "속도와 반응성을 중시하는 포장도로 라이더에게 어울려요." };
    return { id: "roubaix-sl8-comp", type: "로드 엔듀런스", name: "Roubaix SL8 Comp", reason: "포장도로에서 오래 편하게 타고 싶은 라이더에게 어울려요." };
}

export const BikeFinder = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const source = params.get("from");
    const accountReturn = source === "account-finder" ? "/mypage?section=finder" : source === "account" ? "/mypage" : null;
    const [answers, setAnswers] = useState<Answers>({});
    const [index, setIndex] = useState(0);
    const [screen, setScreen] = useState<Screen>("questions");
    const [height, setHeight] = useState("");
    const [inseam, setInseam] = useState("");
    const heading = useRef<HTMLHeadingElement>(null);
    const kids = answers.rider === 1;
    const steps: QuestionId[] = kids
        ? ["rider", "age", "budget"]
        : ["rider", "terrain", terrainQuestions[answers.terrain ?? 0], "assist", "budget"];
    const step = steps[index];
    const question: Question = questions[step];
    const bike = getRecommendation(answers);
    const product = bikes.find(({ id }) => id === bike.id);
    const productUrl = product ? `/products/${product.id}` : kids ? "/products?category=아동용" : "/products";
    const reservationUrl = product ? `/dealers/reserve?${new URLSearchParams({ model: product.id })}` : "/dealers/reserve";
    const productImage = product?.image;
    const photo = productImage && <div className="bike-finder__photo"><img src={productImage} alt={bike.name} /></div>;
    const category = product?.category ?? (kids ? "아동용" : null);
    const categoryName = category ? categoryNames[category] ?? category : null;
    const listUrl = category ? `/products?category=${encodeURIComponent(category)}` : "/products";
    const exceedsBudget = product?.price != null && answers.budget !== undefined && product.price > budgetLimits[answers.budget];
    const background = screen !== "questions"
        ? kids ? kidsResultBackground : (() => { const id = terrainQuestions[answers.terrain ?? 0]; return resultBackgrounds[id] ?? backgrounds[id]; })()
        : kids && step === "budget" ? kidsBudgetBackground : backgrounds[step];
    const progress = screen === "questions" ? index + 1 : steps.length;
    const title = {
        questions: question.title,
        result: kids ? "아이와 함께할 자전거를 찾았어요" : "라이딩 목적에 맞는 자전거를 찾았어요",
        size: "키와 인심으로 사이즈 찾기",
        compare: `${bike.name} 사이즈 비교`,
        ride: "어디서 시승해 볼까요?",
    }[screen];

    useEffect(() => {
        window.scrollTo(0, 0);
        heading.current?.focus({ preventScroll: true });
    }, [index, screen]);

    const reset = () => {
        setAnswers({});
        setIndex(0);
        setScreen("questions");
        setHeight("");
        setInseam("");
    };

    const select = (choice: number) => {
        if (index === steps.length - 1) {
            const result = getRecommendation({ ...answers, [step]: choice });
            const match = bikes.find(({ id }) => id === result.id);
            if (match) {
                void getAccountUser().then((user) => {
                    if (!user) return;
                    saveAccountEntry(user.uid, "finder", {
                        id: "latest", productId: match.id, title: match.name, image: match.image, href: `/products/${match.id}`,
                        details: steps.map((id) => questions[id].options[id === step ? choice : answers[id] ?? 0].label).join(" · "),
                        date: new Date().toISOString(),
                    }, 1);
                }).catch(() => {});
            }
        }
        setAnswers((current) => {
            if (step === "rider" && current.rider !== choice) return { rider: choice };
            if (step === "terrain" && current.terrain !== choice) return { rider: current.rider, terrain: choice };
            return { ...current, [step]: choice };
        });
        if (index === steps.length - 1) setScreen("result");
        else setIndex(index + 1);
    };

    return (
        <main className="bike-finder" data-step={screen === "questions" ? step : screen}
            style={{ "--finder-image": `url("${images + background}")` } as CSSProperties}>
            <header className="bike-finder__top">
                <div><span className="bike-finder__point" aria-hidden="true" /> AI BIKE ADVISOR</div>
                <Link to={accountReturn ?? "/#ride-finder"} replace={accountReturn !== null} aria-label="자전거 추천 닫기" onClick={(event) => {
                    if (!accountReturn && state?.returnViaHistory === true && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        navigate(-1);
                    }
                }}><X strokeWidth={1.8} aria-hidden="true" /></Link>
            </header>
            {(screen === "questions" || screen === "result") && (
                <div className="bike-finder__progress" role="progressbar" aria-label="추천 진행률"
                    aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={progress}>
                    {steps.map((id, stepIndex) => <span key={id} data-done={stepIndex < progress} />)}
                </div>
            )}
            <div className="bike-finder__content">
                {screen !== "questions" && screen !== "result" && (
                    <button className="bike-finder__back" type="button" onClick={() => setScreen("result")}>← 추천 결과 돌아가기</button>
                )}
                {(screen === "questions" || screen === "result") && (
                    <p className="bike-finder__step"><img src={images + "home/hero-specialized-mark.png"} alt="" />{screen === "result" ? "추천 결과" : `질문 ${progress} / ${steps.length}`}</p>
                )}
                <h1 ref={heading} tabIndex={-1}>{title}</h1>
                {screen === "questions" && (
                    <>
                        <p className="bike-finder__description">{kids && step === "budget" ? kidsBudgetDetail : question.detail}</p>
                        <ul className={step === "budget" ? "bike-finder__choices bike-finder__choices--budget" : "bike-finder__choices"}>
                            {question.options.map(({ label, detail }, choice) => (
                                <li key={label}>
                                    <button type="button" aria-pressed={answers[step] === choice} onClick={() => select(choice)}>
                                        <span className="bike-finder__choice-icon" aria-hidden="true">{String.fromCharCode(65 + choice)}</span>
                                        <span className="bike-finder__choice-label"><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {screen === "result" && (
                    <>
                        <ul className="bike-finder__tags" aria-label="선택한 답변">
                            {steps.map((id) => {
                                const option: Option = questions[id].options[answers[id] ?? 0];
                                return <li key={id}><Tag size={12} fill="currentColor" aria-hidden="true" />{option.tag ?? option.label}</li>;
                            })}
                        </ul>
                        <article className="bike-finder__result" data-photo={Boolean(productImage)} data-kids={kids}>
                            {photo}
                            <div>
                                <span className="bike-finder__eyebrow">추천 모델 · {bike.type}</span>
                                <h2>{bike.name}</h2>
                                {product?.page?.subtitle && <p className="bike-finder__spec">{product.page.subtitle}</p>}
                                <p>{bike.reason}</p>
                                {product && <strong className="bike-finder__price">{formatProductPrice(product.price)}</strong>}
                                {exceedsBudget && <p>이 모델의 가격은 선택한 예산보다 높아요.</p>}
                                {product?.page?.officialPriceReference && <p>구매 가능 여부는 상품 상세의 공식몰 링크에서 확인해 주세요.</p>}
                                <div className="bike-finder__actions">
                                    {kids ? <Link to="/dealers">대리점 찾기</Link> : <Link to={reservationUrl}>시승·피팅 예약</Link>}
                                    <Link to={productUrl}>{product ? "상품 보기" : "상품 둘러보기"}</Link>
                                </div>
                            </div>
                        </article>
                        <div className="bike-finder__more">
                            <p>다른 {categoryName ?? ""} 자전거도 궁금한가요?</p>
                            <Link to={listUrl}>전체 {categoryName ? categoryName + " " : ""}자전거 보기</Link>
                        </div>
                    </>
                )}
                {screen === "size" && (
                    <form className="bike-finder__form" onSubmit={(event) => { event.preventDefault(); setScreen("compare"); }}>
                        <p>{bike.name}의 사이즈 비교 화면을 확인해 보세요.</p>
                        <div className="bike-finder__measurements">
                            <label>키 (cm)<input type="number" min="70" max="230" required value={height} onChange={(event) => setHeight(event.target.value)} /></label>
                            <label>인심 (cm)<input type="number" min="25" max="120" required value={inseam} onChange={(event) => setInseam(event.target.value)} /></label>
                        </div>
                        <div className="bike-finder__actions"><button type="submit">사이즈 비교 보기</button><button type="button" onClick={() => { setHeight(""); setInseam(""); }}>초기화</button></div>
                    </form>
                )}
                {screen === "compare" && (
                    <section className="bike-finder__form">
                        <p>입력한 키 {height}cm · 인심 {inseam}cm</p>
                        <p>아래는 사이즈 비교 화면 예시예요. 모델별 권장 사이즈 기준은 준비 중이에요.</p>
                        <div className="bike-finder__measurements">
                            {(kids ? ["어린이 사이즈 A", "어린이 사이즈 B"] : ["52", "54"]).map((size) => <div key={size}><h2>{size}</h2><p>상세 치수 준비 중</p></div>)}
                        </div>
                        <div className="bike-finder__actions"><button type="button" onClick={() => setScreen("ride")}>시승 알아보기</button><button type="button" onClick={() => setScreen("size")}>입력 수정</button></div>
                    </section>
                )}
                {screen === "ride" && (
                    <article className="bike-finder__result" data-photo={Boolean(productImage)}>
                        {photo}
                        <div><h2>{bike.name}</h2><p>가까운 매장과 시승 예약을 확인해 보세요.</p>
                            <div className="bike-finder__actions"><Link to={reservationUrl}>시승 예약</Link><Link to="/dealers">대리점 찾기</Link></div>
                        </div>
                    </article>
                )}
            </div>
            {(screen === "questions" || screen === "result") && (
                <nav className="bike-finder__navigation" aria-label="추천 단계 이동">
                    <button type="button" disabled={index === 0 && screen === "questions"} onClick={() => {
                        if (screen === "result") setScreen("questions");
                        else setIndex(index - 1);
                    }}><ArrowLeft size={18} aria-hidden="true" /> 이전 질문</button>
                    <button type="button" onClick={reset}>다시 시작 <RotateCcw size={20} aria-hidden="true" /></button>
                </nav>
            )}
            <footer className="bike-finder__footer"><span>© Specialized Bicycle Components</span><span>대한민국 · 한국어</span></footer>
        </main>
    );
};
