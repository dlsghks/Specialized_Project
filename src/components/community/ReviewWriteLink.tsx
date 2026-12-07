import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import "../../styles/components/community/StoreReviews.scss";

const labels = { bike: "사용후기 작성하기", store: "매장 후기 작성하기" };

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
    const label = <>{labels[kind]}<ChevronRight size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /></>;
    // 로그인 확인 전에는 같은 모양으로 비활성, 로그인 전이면 로그인 후 작성 화면으로 돌아오게 함
    return <div className="review-write-action">
        {signedIn === undefined ? <button type="button" className="review-primary" disabled>{label}</button> :
            <Link className="review-primary" to={signedIn ? path : "/login"} state={signedIn ? undefined : { returnTo: path }}>{label}</Link>}
    </div>;
}
