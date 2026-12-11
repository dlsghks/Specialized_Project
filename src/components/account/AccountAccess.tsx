import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, Pause, Play } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import "swiper/css";
import { getRiderReviews, riderReviewPath } from "../../data/riderReviews";
import "../../styles/pages/Login.scss";

import { addCartItem, isCartItem, resumeGuestOrder } from "../../data/commerce";
import { firebaseConfig } from "../../firebase/firebaseConfig";

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);

const rememberedEmailKey = "specialized:remembered-email";
const slides = [
    { image: "/images/account/login.webp", title: "WE ARE RIDERS.", description: "라이더의 경험에서 시작합니다." },
    { image: "/images/account/signup.webp", title: "BUILT TO INNOVATE.", description: "더 나은 라이딩을 위해 익숙한 기준에 도전합니다." },
    { image: "/images/account/ride.webp", title: "RIDING CHANGES LIVES.", description: "우리는 자전거가 삶을 바꿀 수 있다고 믿습니다." },
];

function readRememberedEmail() {
    try {
        return localStorage.getItem(rememberedEmailKey) ?? "";
    } catch {
        return "";
    }
}

function PasswordField({ id, name, autoComplete, placeholder, minLength, value, onChange }: {
    id: string;
    name: string;
    autoComplete: string;
    placeholder: string;
    minLength?: number;
    value: string;
    onChange: (value: string) => void;
}) {
    const [visible, setVisible] = useState(false);
    return (
        <div className="account-access__password">
            <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete}
                placeholder={placeholder} minLength={minLength} value={value}
                onChange={(event) => onChange(event.target.value)} required />
            <button type="button" aria-label={`${id === "account-password-confirm" ? "비밀번호 확인" : "비밀번호"} ${visible ? "숨기기" : "표시"}`}
                onClick={() => setVisible((current) => !current)}>
                {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
        </div>
    );
}

function authMessage(error: unknown, signup: boolean) {
    const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
    switch (code) {
        case "auth/email-already-in-use": return "이미 가입된 이메일이에요. 로그인해 주세요.";
        case "auth/invalid-email": return "이메일 주소를 다시 확인해 주세요.";
        case "auth/weak-password":
        case "auth/password-does-not-meet-requirements": return "비밀번호가 가입 조건을 충족하지 않아요. 다른 비밀번호를 입력해 주세요.";
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential": return "이메일과 비밀번호를 다시 확인해 주세요.";
        case "auth/popup-closed-by-user": return "Google 로그인 창이 닫혔어요.";
        case "auth/popup-blocked": return "브라우저에서 팝업을 허용한 뒤 다시 시도해 주세요.";
        case "auth/network-request-failed": return "연결 상태를 확인한 뒤 다시 시도해 주세요.";
        case "auth/too-many-requests": return "시도가 너무 많아요. 잠시 후 다시 시도해 주세요.";
        case "auth/operation-not-allowed": return "현재 이 로그인 방법을 사용할 수 없어요.";
        default: return signup ? "회원가입을 완료하지 못했어요. 다시 시도해 주세요." : "로그인을 완료하지 못했어요. 다시 시도해 주세요.";
    }
}

function internalReturnPath(value: unknown): string | null {
    if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith("//")) return null;
    try {
        if (/^\/(login|signup)\/*$/i.test(decodeURIComponent(url.pathname))) return null;
    } catch {
        return null;
    }
    return url.pathname + url.search + url.hash;
}

export function AccountAccess({ signup = false }: { signup?: boolean }) {
    const { state } = useLocation();
    const navigate = useNavigate();
    useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [signup]);
    const review = state?.reviewId ? getRiderReviews().find(({ id }) => id === state.reviewId) : null;
    const reviewDestination = review ? riderReviewPath(review.id) + "#review-comments" : null;
    const returnTo = internalReturnPath(state?.returnTo) ?? reviewDestination ?? "/";
    const returnState = state?.returnTo === "/dealers/reserve" && state.returnState === undefined
        ? { bookingDraft: state.bookingDraft, store: state.store, resumedBooking: state.resumedBooking }
        : state?.returnState;

    const inFlight = useRef(false);
    const [pending, setPending] = useState<"email" | "google" | "reset" | null>(null);
    const [error, setError] = useState("");
    const [resetMode, setResetMode] = useState(false);
    const [notice, setNotice] = useState("");
    const [slideIndex, setSlideIndex] = useState(signup ? 1 : 0);
    const slider = useRef<SwiperClass | null>(null);
    const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [playing, setPlaying] = useState(!reducedMotion);

    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => slider.current?.slideNext(), 5000);
        return () => window.clearTimeout(timer);
    }, [playing, slideIndex]);
    const [name, setName] = useState("");
    const [email, setEmail] = useState(() => signup ? "" : readRememberedEmail());
    const [rememberEmail, setRememberEmail] = useState(() => !signup && Boolean(readRememberedEmail()));
    const [profileSaveFailed, setProfileSaveFailed] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    async function authenticate(method: "email" | "google" | "reset", email = "", password = "") {
        if (inFlight.current || !configured) return;
        inFlight.current = true;
        setPending(method);
        setError("");
        setNotice("");
        try {
            const [{ auth, googleProvider }, firebase] = await Promise.all([
                import("../../firebase/firebase"),
                import("firebase/auth"),
            ]);
            if (method === "reset") {
                try {
                    await firebase.sendPasswordResetEmail(auth, email);
                } catch (cause) {
                    if (!(typeof cause === "object" && cause !== null && "code" in cause && cause.code === "auth/user-not-found")) throw cause;
                }
                setNotice("가입된 이메일이라면 비밀번호 재설정 링크를 받을 수 있어요.");
                return;
            }
            if (method === "google") {
                await auth.authStateReady();
                if (!auth.currentUser) await firebase.signInWithPopup(auth, googleProvider);
            } else if (signup) {
                const { user } = await firebase.createUserWithEmailAndPassword(auth, email, password);
                try {
                    await firebase.updateProfile(user, { displayName: name.trim() });
                } catch {
                    setProfileSaveFailed(true);
                    return;
                }
            } else {
                await firebase.signInWithEmailAndPassword(auth, email, password);
                try {
                    if (rememberEmail) localStorage.setItem(rememberedEmailKey, email);
                    else localStorage.removeItem(rememberedEmailKey);
                } catch {
                    // Storage can be unavailable in private or restricted browsers.
                }
            }
            if (returnTo === "/checkout" && state?.directItem) {
                const item = state.directItem;
                try {
                    if (!auth.currentUser || !isCartItem(item) || item.id !== returnState?.buyNowId || item.quantity !== 1) {
                        throw new Error("Invalid direct purchase");
                    }
                    await addCartItem(item, true, auth.currentUser.uid);
                } catch {
                    navigate("/cart", { replace: true, state: { cartNotice: "바로 구매 상품을 담지 못했어요. 상품을 다시 선택해 주세요." } });
                    return;
                }
            } else if (returnTo === "/checkout" && state?.resumeGuestOrder && Array.isArray(returnState?.selectedIds)) {
                try {
                    if (!auth.currentUser) throw new Error("Missing account");
                    const combined = await resumeGuestOrder(auth.currentUser.uid, returnState.selectedIds);
                    if (combined) {
                        navigate("/cart", { replace: true, state: { ...returnState, cartNotice: "같은 상품의 수량을 합쳤어요. 주문 전 수량을 확인해 주세요." } });
                        return;
                    }
                } catch {
                    navigate("/cart", { replace: true, state: { cartNotice: "비회원 상품을 가져오지 못했어요. 장바구니를 확인해 주세요." } });
                    return;
                }
            }
            navigate(returnTo, { replace: true, state: returnState });
        } catch (cause) {
            setError(method === "reset" ? "재설정 이메일을 보내지 못했어요. 다시 시도해 주세요." : authMessage(cause, signup));
        } finally {
            inFlight.current = false;
            setPending(null);
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (inFlight.current) return;
        if (signup && !name.trim()) {
            setError("이름을 입력해 주세요.");
            return;
        }
        if (signup && password !== confirmPassword) {
            setError("비밀번호 확인이 일치하지 않아요.");
            return;
        }
        void authenticate(resetMode ? "reset" : "email", email.trim(), password);
    }

    return (
        <main className="account-access" data-mode={signup ? "signup" : "login"} aria-labelledby="account-title">
            <div className="account-access__visual">
                <Swiper className="account-access__carousel" initialSlide={signup ? 1 : 0} loop threshold={8}
                    speed={reducedMotion ? 0 : 480} onSwiper={(swiper) => { slider.current = swiper; }}
                    onRealIndexChange={(swiper) => setSlideIndex(swiper.realIndex)}>
                    {slides.map(({ image, title, description }, index) => (
                        <SwiperSlide key={image} aria-hidden={index !== slideIndex}>
                            <img className="account-access__photo" src={image} alt="" draggable={false} />
                            <div className="account-access__caption">
                                <strong>{title}</strong>
                                <p>{description}</p>
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>
                <Link className="account-access__mark" to={reviewDestination ?? "/"} aria-label={reviewDestination ? "후기로 돌아가기" : "스페셜라이즈드 홈으로"}>
                    <img src="/images/specialized-logo.svg" alt="" />
                </Link>
                <div className="account-access__slides" role="group" aria-label="소개 이미지">
                    {slides.map(({ title }, index) => (
                        <button type="button" key={title} aria-label={title} aria-pressed={index === slideIndex}
                            onClick={() => slider.current?.slideToLoop(index)} />
                    ))}
                </div>
                <button type="button" className="account-access__rotation" aria-label={playing ? "자동 전환 일시정지" : "자동 전환 재생"}
                    onClick={() => setPlaying((current) => !current)}>
                    {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                </button>
            </div>
            <div className="account-access__panel">
                <div className="account-access__content">
                    <h1 id="account-title">{resetMode ? "비밀번호 찾기" : signup ? "Sign up" : "Login"}</h1>
                    <p>{resetMode ? "비밀번호 재설정 링크를 받을 이메일을 입력해 주세요."
                        : signup ? "스페셜라이즈드 계정을 만들어 보세요." : "스페셜라이즈드 계정으로 로그인하세요."}</p>
                    {profileSaveFailed ? <p role="status">
                        계정은 만들어졌지만 이름을 저장하지 못했어요. <Link to="/mypage?section=profile" replace>프로필 수정</Link>에서 이름을 저장해 주세요.
                    </p> : <>
                        <form className="account-access__form" onSubmit={submit} aria-busy={pending !== null}>
                            {signup && <div className="account-access__field">
                                <label htmlFor="account-name">이름</label>
                                <input id="account-name" name="name" type="text" autoComplete="name" placeholder="이름을 입력해 주세요"
                                    maxLength={120} value={name} onChange={(event) => setName(event.target.value)} required />
                            </div>}
                            <div className="account-access__field">
                                <label htmlFor="account-email">이메일</label>
                                <input id="account-email" name="email" type="email" autoComplete="email" placeholder={signup ? "이메일 주소를 입력해 주세요" : "test@example.com"}
                                    value={email} onChange={(event) => setEmail(event.target.value)} required />
                            </div>
                            {!resetMode && <div className="account-access__field">
                                <label htmlFor="account-password">비밀번호</label>
                                <PasswordField id="account-password" name="password" autoComplete={signup ? "new-password" : "current-password"}
                                    placeholder={signup ? "비밀번호를 입력해 주세요" : "1234"} minLength={signup ? 6 : undefined} value={password} onChange={setPassword} />
                            </div>}
                            {signup && <>
                                <div className="account-access__field">
                                    <label htmlFor="account-password-confirm">비밀번호 확인</label>
                                    <PasswordField id="account-password-confirm" name="confirmPassword" autoComplete="new-password"
                                        placeholder="비밀번호를 한 번 더 입력해 주세요" value={confirmPassword} onChange={setConfirmPassword} />
                                </div>
                                <div className="account-access__options">
                                    <input id="account-consent" type="checkbox" required />
                                    <label htmlFor="account-consent">[필수] 이용약관 및 개인정보 수집·이용에 동의합니다.</label>
                                </div>
                                <div className="account-access__policies">
                                    <Link to="/info/terms" target="_blank" rel="noopener noreferrer">이용약관</Link>
                                    <Link to="/info/privacy" target="_blank" rel="noopener noreferrer">개인정보취급방침</Link>
                                </div>
                            </>}
                            {!signup && !resetMode && <div className="account-access__options">
                                <label><input type="checkbox" checked={rememberEmail} onChange={(event) => setRememberEmail(event.target.checked)} /> 이메일 기억하기</label>
                                <button type="button" className="account-access__text-button" disabled={pending !== null}
                                    onClick={() => { setError(""); setResetMode(true); }}>비밀번호 찾기</button>
                            </div>}
                            {error && <p className="account-access__error" role="alert">{error}</p>}
                            {notice && <p role="status">{notice}</p>}
                            {!configured && <p role="status">현재 계정 서비스를 이용할 수 없어요.</p>}
                            <button className="account-access__primary" type="submit" disabled={pending !== null || !configured}>
                                {pending === "email" || pending === "reset" ? "처리 중…" : resetMode ? "재설정 이메일 보내기" : signup ? "회원가입" : "로그인"}
                            </button>
                        </form>
                        {!signup && !resetMode && <>
                            <div className="account-access__divider"><span>간편 로그인</span></div>
                            <div className="account-access__social">
                                <button type="button" disabled={pending !== null || !configured} onClick={() => void authenticate("google")}>
                                    <span className="account-access__google-mark" aria-hidden="true">G</span>
                                    {pending === "google" ? "Google 연결 중…" : "Google로 로그인"}
                                </button>
                            </div>
                        </>}
                    </>}
                </div>
                {signup && !resetMode && <p className="account-access__switch">회원으로 주문하면 주문 내역을 계정에서 확인하고, 결제 시 시연용 쿠폰과 포인트를 사용할 수 있어요.</p>}
                <p className="account-access__switch">
                    {resetMode ? <button type="button" className="account-access__text-button" disabled={pending !== null}
                        onClick={() => { setNotice(""); setError(""); setResetMode(false); }}>로그인으로 돌아가기</button> : <>
                        {signup ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}{" "}
                        <Link to={signup ? "/login" : "/signup"} state={state}>{signup ? "로그인" : "회원가입"}</Link>
                    </>}
                </p>
            </div>
        </main>
    );
}
