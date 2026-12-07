import { Fragment } from "react";
import { Link } from "react-router-dom";

type Crumb = { label: string; to?: string };

export function Breadcrumbs({ className, items }: { className: string; items: Crumb[] }) {
    return (
        <nav className={className} aria-label="현재 위치">
            {[{ label: "홈", to: "/" }, ...items].map(({ label, to }, index) => {
                const current = index === items.length ? "page" : undefined;
                return (
                    <Fragment key={index}>
                        {index > 0 && <span aria-hidden="true"> / </span>}
                        {to ? <Link to={to} aria-current={current}>{label}</Link> : <span aria-current={current}>{label}</span>}
                    </Fragment>
                );
            })}
        </nav>
    );
}
