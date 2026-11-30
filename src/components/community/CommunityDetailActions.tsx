import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Link2 } from "lucide-react";
import { Link } from "react-router-dom";
import { officialCommunity } from "../../data/community";

export function DetailNavigation({ athlete, crumb, returnTo }: { athlete: boolean; crumb?: string; returnTo: string }) {
    const menu = useRef<HTMLElement>(null);

    useLayoutEffect(() => {
        const nav = menu.current;
        const current = nav?.querySelector("[aria-current='page']");
        if (!nav || !current) return;
        nav.scrollLeft += Math.max(0, current.getBoundingClientRect().right - nav.getBoundingClientRect().right);
    }, [athlete]);

    return (
        <>
            <nav className="community-detail__breadcrumbs community-width" aria-label="현재 위치">
                <Link to="/">홈</Link>
                <Link to="/community">라이더 커뮤니티</Link>
                <Link to={returnTo} aria-current={crumb ? undefined : "page"}>{athlete ? "선수" : "스토리 · 가이드"}</Link>
                {crumb && <span aria-current="page">{crumb}</span>}
            </nav>
            <div className="community-nav community-detail__navigation">
                <div className="community-nav__inner community-width">
                    <nav aria-label="커뮤니티 메뉴" ref={menu}>
                        <Link to="/community?tab=all">전체</Link>
                        <Link to="/community?tab=all#community-purchase-reviews">구매자 사용 후기</Link>
                        <Link to="/community?tab=all#community-store-reviews">매장 방문 후기</Link>
                        <Link to="/community?tab=stories" aria-current={athlete ? undefined : "page"}>스토리 · 가이드</Link>
                        <Link to="/community?tab=athletes" aria-current={athlete ? "page" : undefined}>선수</Link>
                        <a href={officialCommunity + "stories"}>뉴스 · 이벤트</a>
                    </nav>
                    <Link className="community-detail__back" to={returnTo}><ArrowLeft size={15} aria-hidden="true" />{athlete ? "선수 목록" : "목록으로"}</Link>
                </div>
            </div>
        </>
    );
}

export function DetailShare({ label }: { label: string }) {
    const [result, setResult] = useState<"copied" | "manual">();

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href.split("#")[0]);
            setResult("copied");
        } catch {
            setResult("manual");
        }
    };

    return (
        <div className="community-detail__share">
            <button type="button" onClick={() => { void copy(); }}><Link2 size={15} aria-hidden="true" />{label}</button>
            {result === "copied" && <span role="status">링크를 복사했어요.</span>}
            {result === "manual" && (
                <input aria-label="공유 링크" readOnly value={window.location.href.split("#")[0]}
                    onFocus={(event) => event.currentTarget.select()} />
            )}
        </div>
    );
}
