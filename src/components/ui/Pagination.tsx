import type { MouseEventHandler, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

type PageNavigation =
    | { pageHref: (page: number) => string; controls?: never; onLinkClick?: MouseEventHandler<HTMLAnchorElement>; onPageChange?: never }
    | { pageHref?: never; onLinkClick?: never; onPageChange: (page: number) => void; controls?: "next" | "both" };

export function Pagination({ className, label, page, pageCount, pages, pageHref, onLinkClick, onPageChange, controls = "next", nextContent }: PageNavigation & {
    className: string;
    label: string;
    page: number;
    pageCount: number;
    pages?: number[];
    nextContent?: ReactNode;
}) {
    if (pageCount < 2 && controls === "next") return null;
    const numbers = pages ?? Array.from({ length: pageCount }, (_, index) => index + 1);
    return (
        <nav className={className} aria-label={label}>
            {pageHref && (page > 1
                ? <Link to={pageHref(page - 1)} onClick={onLinkClick} aria-label="이전 페이지"><ChevronLeft aria-hidden="true" /></Link>
                : <span aria-hidden="true"><ChevronLeft /></span>)}
            {!pageHref && controls === "both" && <button type="button" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} aria-label="이전 페이지">‹</button>}
            {numbers.map((number) => {
                const current = page === number ? "page" : undefined;
                const accessibleLabel = `${number} 페이지`;
                return pageHref
                    ? <Link key={number} to={pageHref(number)} onClick={onLinkClick} aria-current={current} aria-label={accessibleLabel}>{number}</Link>
                    : <button key={number} type="button" onClick={() => onPageChange?.(number)} aria-current={current} aria-label={accessibleLabel}>{number}</button>;
            })}
            {pageHref ? (page < pageCount
                ? <Link to={pageHref(page + 1)} onClick={onLinkClick} aria-label="다음 페이지"><ChevronRight aria-hidden="true" /></Link>
                : <span aria-hidden="true"><ChevronRight /></span>)
                : <button type="button" disabled={page >= pageCount} onClick={() => onPageChange?.(page + 1)} aria-label="다음 페이지">
                    {nextContent ?? (controls === "both" ? "›" : "다음")}
                </button>}
        </nav>
    );
}
