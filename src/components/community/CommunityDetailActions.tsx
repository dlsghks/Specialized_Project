import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Link2 } from "lucide-react";
import { Link } from "react-router-dom";

// showMenu=false: 스토리 상세처럼 브레드크럼만 보여 주는 페이지
export function DetailNavigation({ athlete, crumb, returnTo, showMenu = true }: { athlete: boolean; crumb?: string; returnTo: string; showMenu?: boolean }) {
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
            {showMenu && <div className="community-nav community-detail__navigation">
                <div className="community-nav__inner community-width">
                    <nav aria-label="커뮤니티 메뉴" ref={menu}>
                        <Link to="/community?tab=all">전체</Link>
                        <Link to="/community?tab=all#community-purchase-reviews">구매자 사용 후기</Link>
                        <Link to="/community?tab=all#community-store-reviews">매장 방문 후기</Link>
                        <Link to="/community?tab=stories" aria-current={athlete ? undefined : "page"}>스토리 · 가이드</Link>
                        <Link to="/community?tab=athletes" aria-current={athlete ? "page" : undefined}>선수</Link>
                    </nav>
                    <Link className="community-detail__back" to={returnTo}><ArrowLeft size={15} aria-hidden="true" />{athlete ? "선수 목록" : "목록으로"}</Link>
                </div>
            </div>}
        </>
    );
}

// 시안의 공유 아이콘 (18×18, 선 1.35, 36px 버튼 기준 좌표를 그대로 사용)
function ShareIcon() {
    return (
        <svg width="18" height="18" viewBox="9 9 18 18" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18.0012 19.8746V11.8496M21.3012 15.1496L18.0012 11.8496L14.7012 15.1496" />
            <path d="M12.75 17.625V24.15H23.25V17.625" />
        </svg>
    );
}

// iconOnly: 36px 원형 링크 복사 버튼 (글자는 화면 낭독기로만 읽음)
export function DetailShare({ label, iconOnly = false }: { label: string; iconOnly?: boolean }) {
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
            <button type="button" className={iconOnly ? "community-detail__share-icon" : undefined} aria-label={iconOnly ? label : undefined} onClick={() => { void copy(); }}>{iconOnly ? <ShareIcon /> : <Link2 size={15} aria-hidden="true" />}{!iconOnly && label}</button>
            {result === "copied" && <span role="status">링크를 복사했어요.</span>}
            {result === "manual" && (
                <input aria-label="공유 링크" readOnly value={window.location.href.split("#")[0]}
                    onFocus={(event) => event.currentTarget.select()} />
            )}
        </div>
    );
}
