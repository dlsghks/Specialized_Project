import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { Link, Navigate } from "react-router-dom";
import "../styles/pages/Login.scss";

export function MyPage() {
    const [user, setUser] = useState<User | null>();
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        const unavailable = () => {
            if (active) setError("계정 정보를 불러오지 못했어요.");
        };
        void import("../firebase/firebase").then(({ auth }) => {
            if (active) unsubscribe = auth.onAuthStateChanged(setUser, unavailable);
        }).catch(unavailable);
        return () => {
            active = false;
            unsubscribe?.();
        };
    }, []);

    async function logout() {
        setPending(true);
        setError("");
        try {
            const { auth } = await import("../firebase/firebase");
            await auth.signOut();
        } catch {
            setError("로그아웃을 완료하지 못했어요. 다시 시도해 주세요.");
        } finally {
            setPending(false);
        }
    }

    if (user === null) return <Navigate to="/login" replace />;

    return (
        <section className="account-profile" aria-labelledby="account-profile-title">
            <h1 id="account-profile-title">마이페이지</h1>
            {user && <>
                <p><strong>{user.displayName || user.email}</strong> 계정으로 로그인했어요.</p>
                <Link to="/products">상품 둘러보기</Link>
                <button className="account-access__google" disabled={pending} type="button" onClick={() => void logout()}>로그아웃</button>
            </>}
            {user === undefined && !error && <p role="status">계정 확인 중…</p>}
            {error && <p role="alert">{error}</p>}
        </section>
    );
}
