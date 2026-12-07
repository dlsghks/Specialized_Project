import { ArrowRight } from "lucide-react";
import { Link, type To } from "react-router-dom";
import "../../styles/components/BrowseLink.scss";

type Destination =
    | { to: To; href?: never; onClick?: never }
    | { href: string; to?: never; onClick?: never }
    | { onClick: () => void; to?: never; href?: never };

export function BrowseLink({ to, href, onClick, label = "전체 보기", accessibleLabel }: Destination & {
    label?: string;
    accessibleLabel?: string;
}) {
    const content = <>{label}<ArrowRight size={16} aria-hidden="true" /></>;
    if (to !== undefined) return <Link className="browse-link" to={to} aria-label={accessibleLabel}>{content}</Link>;
    if (href !== undefined) return <a className="browse-link" href={href} aria-label={accessibleLabel}>{content}</a>;
    return <button className="browse-link" type="button" onClick={onClick} aria-label={accessibleLabel}>{content}</button>;
}
