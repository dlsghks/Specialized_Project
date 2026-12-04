import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../../styles/components/community/StoreReviews.scss";

export function ReviewWriteLink({ kind }: { kind: "bike" | "store" }) {
    const [signedIn, setSignedIn] = useState<boolean | undefined>(undefined);
    const path = kind === "store" ? "/community/store-reviews/write" : "/community/reviews/write";
    useEffect(() => {
        let active = true;
        let stop: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) stop = auth.onAuthStateChanged(user => setSignedIn(!!user), () => setSignedIn(false));
        }).catch(() => { if (active) setSignedIn(false); });
        return () => { active = false; stop?.(); };
    }, []);
    return <div className="review-write-action">
        {signedIn === undefined ? <button type="button" className="review-primary" disabled>로그인 확인 중</button> :
            <Link className="review-primary" to={signedIn ? path : "/login"} state={signedIn ? undefined : { returnTo: path }}>{signedIn ? "작성하기" : "로그인 후 작성하기"} ›</Link>}
    </div>;
}
