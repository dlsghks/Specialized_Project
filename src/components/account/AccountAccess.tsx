import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getRiderReviews, riderReviewPath } from "../../data/riderReviews";
import "../../styles/pages/Login.scss";

import { firebaseConfig } from "../../firebase/firebaseConfig";

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);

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

export function AccountAccess({ signup = false }: { signup?: boolean }) {
    const { state } = useLocation();
    const navigate = useNavigate();
    const requested = typeof state?.returnTo === "string" &&
        /^\/community\/(?:reviews|store-reviews)\/[a-zA-Z0-9-]+(?:#review-comments)?$/.test(state.returnTo)
        ? state.returnTo : null;
    const review = state?.reviewId ? getRiderReviews().find(({ id }) => id === state.reviewId) : null;
    const reviewDestination = requested ?? (review ? riderReviewPath(review.id) + "#review-comments" : null);
    const productDestination = typeof state?.returnTo === "string" && /^\/products\/[a-zA-Z0-9-]+$/.test(state.returnTo) ? state.returnTo : null;
    const returnTo = reviewDestination ?? productDestination ?? "/mypage";

    const inFlight = useRef(false);
    const [pending, setPending] = useState<"email" | "google" | null>(null);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [profileSaveFailed, setProfileSaveFailed] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    async function authenticate(method: "email" | "google", email = "", password = "") {
        if (inFlight.current || !configured) return;
        inFlight.current = true;
        setPending(method);
        setError("");
        try {
            const [{ auth, googleProvider }, firebase] = await Promise.all([
                import("../../firebase/firebase"),
                import("firebase/auth"),
            ]);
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
            }
            navigate(returnTo, { replace: true });
        } catch (cause) {
            setError(authMessage(cause, signup));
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
        void authenticate("email", email.trim(), password);
    }

    return (
        <section className="account-access" data-mode={signup ? "signup" : "login"} aria-labelledby="account-title">
            <div className="account-access__visual">
                <img src={signup ? "/images/products/tarmac-sl9/race-hero.webp" : "/images/home/hero-customization.webp"} alt="" />
                <div aria-hidden="true">
                    <img className="account-access__mark" src="/images/specialized-logo.svg" alt="" />
                    <span>{signup ? "FIND YOUR RIDE" : "WELCOME BACK"}</span>
                </div>
            </div>
            <div className="account-access__panel">
                <div className="account-access__content">
                    <Link className="account-access__back" to={reviewDestination ?? "/"}>
                        <ArrowLeft size={16} aria-hidden="true" /> {reviewDestination ? "후기로 돌아가기" : "홈으로"}
                    </Link>
                    <h1 id="account-title">{signup ? "회원가입" : "로그인"}</h1>
                    <p>{reviewDestination ? "계정에 접속하면 후기 화면으로 돌아갑니다." : signup ? "이메일로 스페셜라이즈드 계정을 만들어 보세요." : "스페셜라이즈드 계정으로 로그인하세요."}</p>
                    {profileSaveFailed ? <p role="status">
                        계정은 만들어졌지만 이름을 저장하지 못했어요. <Link to="/mypage?section=profile" replace>프로필 수정</Link>에서 이름을 저장해 주세요.
                    </p> : <>
                        <form className="account-access__form" onSubmit={submit} aria-busy={pending !== null}>
                            {signup && <>
                                <label htmlFor="account-name">이름</label>
                                <input id="account-name" name="name" type="text" autoComplete="name" placeholder="이름 입력"
                                    maxLength={120} value={name} onChange={(event) => setName(event.target.value)} required />
                            </>}
                            <label htmlFor="account-email">이메일</label>
                            <input id="account-email" name="email" type="email" autoComplete="email" placeholder="name@example.com" value={email}
                                onChange={(event) => setEmail(event.target.value)} required />
                            <label htmlFor="account-password">비밀번호</label>
                            <div className="account-access__password">
                                <input id="account-password" name="password" type={showPassword ? "text" : "password"}
                                    autoComplete={signup ? "new-password" : "current-password"}
                                    placeholder={signup ? "6자 이상 입력" : "비밀번호 입력"}
                                    minLength={signup ? 6 : undefined} value={password}
                                    onChange={(event) => setPassword(event.target.value)} required />
                                <button type="button" aria-label="비밀번호 표시" aria-pressed={showPassword}
                                    onClick={() => setShowPassword((visible) => !visible)}>
                                    {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                                </button>
                            </div>
                            {signup && <>
                                <label htmlFor="account-password-confirm">비밀번호 확인</label>
                                <input id="account-password-confirm" name="confirmPassword" type="password" autoComplete="new-password" placeholder="비밀번호 다시 입력"
                                    value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                            </>}
                            {error && <p className="account-access__error" role="alert">{error}</p>}
                            {!configured && <p role="status">현재 계정 서비스를 이용할 수 없어요.</p>}
                            <button className="account-access__primary" type="submit" disabled={pending !== null || !configured}>
                                {pending === "email" ? "처리 중…" : signup ? "계정 만들기" : "로그인"}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        </form>
                        <div className="account-access__divider"><span>또는</span></div>
                        <button className="account-access__google" type="button" disabled={pending !== null || !configured} onClick={() => void authenticate("google")}>
                            {pending === "google" ? "Google 연결 중…" : "Google 계정으로 계속하기"}
                        </button>
                        <p className="account-access__switch">
                            {signup ? "이미 계정이 있나요?" : "처음 이용하시나요?"}{" "}
                            <Link to={signup ? "/login" : "/signup"} state={state}>{signup ? "로그인" : "회원가입"}</Link>
                        </p>
                    </>}
                </div>
            </div>
        </section>
    );
}
