import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, RotateCcw, X } from "lucide-react";
import { getAccountUser, saveAccountEntry } from "../data/accountActivity";
import { bikes, formatProductPrice } from "../data/products";
import "../styles/pages/BikeFinder.scss";

type Option = { label: string; detail?: string };
type Question = { title: string; detail: string; options: Option[] };
type Screen = "questions" | "result" | "size" | "compare" | "ride";

const questions = {
    rider: {
        title: "누구를 위한 자전거인가요?",
        detail: "자전거를 탈 라이더를 선택해 주세요.",
        options: [
            { label: "나를 위한 자전거", detail: "라이딩 스타일에 맞는 자전거를 찾고 있어요." },
            { label: "아이를 위한 자전거", detail: "아이의 첫 라이딩을 준비하고 있어요." },
        ],
    },
    terrain: {
        title: "주로 어디를 달리나요?",
        detail: "가장 자주 달릴 곳을 선택해 주세요.",
        options: [
            { label: "포장도로" }, { label: "그래블 · 비포장" },
            { label: "산 · 트레일" }, { label: "도심 · 출퇴근" },
        ],
    },
    road: {
        title: "포장도로에서 어떻게 타고 싶나요?",
        detail: "가장 가까운 라이딩 스타일을 골라 주세요.",
        options: [{ label: "빠르게" }, { label: "오래 편하게" }, { label: "입문 운동" }],
    },
    gravel: {
        title: "비포장길에서 어떻게 타고 싶나요?",
        detail: "평소 즐기는 주행 방식을 선택해 주세요.",
        options: [{ label: "그래블 레이스" }, { label: "모험 · 바이크패킹" }],
    },
    trail: {
        title: "산길에서 어떤 코스를 즐기나요?",
        detail: "가장 자주 타는 코스 유형을 골라 주세요.",
        options: [{ label: "크로스컨트리" }, { label: "트레일" }, { label: "다운힐" }],
    },
    city: {
        title: "도심에서 자전거를 어떻게 쓰나요?",
        detail: "가장 자주 이용할 상황을 선택해 주세요.",
        options: [{ label: "출퇴근 · 통학" }, { label: "동네 이동 · 가벼운 운동" }],
    },
    assist: {
        title: "전기 어시스트가 필요한가요?",
        detail: "오르막과 긴 거리에서 페달링을 도와줄 수 있어요.",
        options: [{ label: "필요해요" }, { label: "필요 없어요" }, { label: "아직 모르겠어요" }],
    },
    age: {
        title: "라이더는 몇 살인가요?",
        detail: "아이의 연령대를 골라 주세요.",
        options: [{ label: "2–5세" }, { label: "6–9세" }, { label: "10세 이상" }],
    },
    budget: {
        title: "어느 정도 예산을 생각하고 있나요?",
        detail: "자전거 구매에 생각하고 있는 가격대를 골라 주세요.",
        options: ["20만–49만 원", "50만–99만 원", "100만–249만 원", "250만–499만 원", "500만–999만 원", "1,000만 원 이상"].map((label) => ({ label })),
    },
} satisfies Record<string, Question>;

type QuestionId = keyof typeof questions;
type Answers = Partial<Record<QuestionId, number>>;
const terrainQuestions = ["road", "gravel", "trail", "city"] as const;

const budgetLimits = [499_999, 999_999, 2_499_999, 4_999_999, 9_999_999, Infinity];

const images = `${import.meta.env.BASE_URL}images/`;
const backgrounds: Record<QuestionId, string> = {
    rider: "home/rider-community-story.webp",
    terrain: "home/hero-advisor.webp",
    road: "community/stories/best-road-bikes.webp",
    gravel: "customize/categories/gravel.webp",
    trail: "customize/categories/mountain.webp",
    city: "community/details/guide-gravel-path.webp",
    assist: "home/hero-advisor.webp",
    age: "community/stories/kids-bikes.webp",
    budget: "home/find-your-ride.webp",
};

function getRecommendation(answers: Answers) {
    if (answers.rider === 1) {
        if (answers.age === 0) return { id: "hotwalk", name: "Hotwalk", reason: "가볍게 균형 잡기를 연습하는 아이에게 어울려요." };
        if (answers.age === 2) return { id: "jett-24", name: "Jett 24", reason: "더 큰 휠이 필요한 어린이 라이더에게 어울려요." };
        return { id: "jett-20", name: "Jett 20", reason: "페달링을 익히고 동네에서 타기 시작하는 아이에게 어울려요." };
    }
    if (answers.assist === 0) return { id: "turbo-vado", name: "Turbo Vado SL 2 4.0", reason: "전기 어시스트가 필요한 일상 주행에 어울려요." };
    if (answers.terrain === 1) return answers.gravel === 0
        ? { id: "4294829", name: "Crux 5 S-Level", reason: "그래블과 비포장을 빠르게 달리는 라이딩에 어울려요." }
        : { id: "4223512", name: "Diverge 4 Comp Alloy", reason: "비포장길 탐험과 장거리 그래블 라이딩에 어울려요." };
    if (answers.terrain === 2) return answers.trail === 2
        ? { id: "4293955", name: "S-Works Demo 11", reason: "가파르고 거친 다운힐 코스를 위한 자전거예요." }
        : answers.trail === 0
            ? { id: "4263610", name: "Rockhopper Comp", reason: "크로스컨트리 코스에 어울려요." }
            : { id: "stumpjumper", name: "Stumpjumper 15 EVO Alloy", reason: "기복이 큰 트레일에 어울려요." };
    if (answers.terrain === 3) return { id: "sirrus-x", name: "Sirrus X 3.0", reason: "출퇴근과 일상 주행에 어울려요." };
    if (answers.road === 0) return { id: "4293533", name: "Tarmac SL9", reason: "속도와 반응성을 중시하는 포장도로 라이더에게 어울려요." };
    return { id: "roubaix-sl8-comp", name: "Roubaix SL8 Comp", reason: "포장도로에서 오래 편하게 타고 싶은 라이더에게 어울려요." };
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
    const productImage = product?.image;
    const photo = productImage && <div className="bike-finder__photo"><img src={productImage} alt={bike.name} /></div>;
    const exceedsBudget = product?.price != null && answers.budget !== undefined && product.price > budgetLimits[answers.budget];
    const background = screen !== "questions"
        ? kids ? backgrounds.age : backgrounds[terrainQuestions[answers.terrain ?? 0]]
        : kids && step === "budget" ? backgrounds.city : backgrounds[step];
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
            style={{ backgroundImage: `linear-gradient(180deg, #1010109c, #10101080 40%, #101010e0), url("${images + background}")` }}>
            <header className="bike-finder__top">
                <div><img src={images + "home/hero-specialized-mark.png"} alt="" /> BIKE ADVISOR</div>
                <Link to={accountReturn ?? "/#ride-finder"} replace={accountReturn !== null} aria-label="자전거 추천 닫기" onClick={(event) => {
                    if (!accountReturn && state?.returnViaHistory === true && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        navigate(-1);
                    }
                }}><X aria-hidden="true" /></Link>
            </header>
            {(screen === "questions" || screen === "result") && (
                <progress value={progress} max={steps.length} aria-label="추천 진행률" />
            )}
            <div className="bike-finder__content">
                {screen !== "questions" && screen !== "result" && (
                    <button className="bike-finder__back" type="button" onClick={() => setScreen("result")}>← 추천 결과 돌아가기</button>
                )}
                {(screen === "questions" || screen === "result") && (
                    <p className="bike-finder__step">{screen === "result" ? "추천 결과" : `질문 ${progress} / ${steps.length}`}</p>
                )}
                <h1 ref={heading} tabIndex={-1}>{title}</h1>
                {screen === "questions" && (
                    <>
                        <p className="bike-finder__description">{question.detail}</p>
                        <ul className={step === "budget" ? "bike-finder__choices bike-finder__choices--budget" : "bike-finder__choices"}>
                            {question.options.map(({ label, detail }, choice) => (
                                <li key={label}>
                                    <button type="button" aria-pressed={answers[step] === choice} onClick={() => select(choice)}>
                                        <span className="bike-finder__choice-icon" aria-hidden="true" />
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
                            {steps.map((id) => <li key={id}>{questions[id].options[answers[id] ?? 0].label}</li>)}
                        </ul>
                        <article className="bike-finder__result" data-photo={Boolean(productImage)}>
                            {photo}
                            <div>
                                <span className="bike-finder__eyebrow">추천 자전거</span>
                                <h2>{bike.name}</h2><p>{bike.reason}</p>
                                {product && <strong className="bike-finder__price">{formatProductPrice(product.price)}</strong>}
                                {exceedsBudget && <p>이 모델의 가격은 선택한 예산보다 높아요.</p>}
                                {product?.page?.officialPriceReference && <p>구매 가능 여부는 상품 상세의 공식몰 링크에서 확인해 주세요.</p>}
                                <div className="bike-finder__actions">
                                    <button type="button" onClick={() => setScreen("size")}>내 사이즈 찾기</button>
                                    <Link to={productUrl}>{product ? "상품 보기" : "상품 둘러보기"}</Link>
                                </div>
                            </div>
                        </article>
                        <div className="bike-finder__more">
                            <button type="button" onClick={() => setScreen("ride")}>시승 알아보기</button>
                            <Link to={kids ? "/products?category=아동용" : "/products"}>다른 자전거 보기</Link>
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
                            <div className="bike-finder__actions"><Link to="/dealers/reserve">시승 예약</Link><Link to="/dealers">대리점 찾기</Link></div>
                        </div>
                    </article>
                )}
            </div>
            {(screen === "questions" || screen === "result") && (
                <nav className="bike-finder__navigation" aria-label="추천 단계 이동">
                    <button type="button" disabled={index === 0 && screen === "questions"} onClick={() => {
                        if (screen === "result") setScreen("questions");
                        else setIndex(index - 1);
                    }}><ArrowLeft size={16} aria-hidden="true" /> 이전 질문</button>
                    <button type="button" onClick={reset}>다시 시작 <RotateCcw size={15} aria-hidden="true" /></button>
                </nav>
            )}
            <footer className="bike-finder__footer"><span>© Specialized Bicycle Components</span><Link to="/support">고객지원</Link></footer>
        </main>
    );
};
