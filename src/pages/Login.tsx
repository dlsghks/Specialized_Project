import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { riderReviewPath, getRiderReviews } from "../data/riderReviews";
import "../styles/pages/Login.scss";

export const Login = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const review = getRiderReviews().find(({ id }) => id === state?.reviewId);
    const requested = typeof state?.returnTo === "string" && /^\/community\/(?:reviews|store-reviews)\/[a-zA-Z0-9-]+(?:#review-comments)?$/.test(state.returnTo) ? state.returnTo : null;
    const returnTo = requested ?? (review ? riderReviewPath(review.id) + "#review-comments" : "/mypage");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const configured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);

    const signIn = async () => {
        if (pending || !configured) return;
        setPending(true);
        setError("");
        try {
            const [{ auth, googleProvider }, { signInWithPopup }] = await Promise.all([
                import("../firebase/firebase"),
                import("firebase/auth"),
            ]);
            await auth.authStateReady();
            if (!auth.currentUser) await signInWithPopup(auth, googleProvider);
            navigate(returnTo, { replace: true });
        } catch {
            setError("로그인을 완료하지 못했어요. 다시 시도해 주세요.");
        } finally {
            setPending(false);
        }
    };

    return (
        <section className="account-login" aria-labelledby="account-login-title">
            <h1 id="account-login-title">로그인</h1>
            {(review || requested) && <p>후기를 작성하거나 참여하려면 로그인해 주세요.</p>}
            <button type="button" disabled={pending || !configured} onClick={() => { void signIn(); }}>
                {pending ? "로그인 중…" : "Google 계정으로 로그인"}
            </button>
            {!configured && <p role="status">현재 로그인 서비스를 이용할 수 없어요.</p>}
            {error && <p role="alert">{error}</p>}
            {(review || requested) && <Link to={returnTo}>후기로 돌아가기</Link>}
        </section>
    );
};
