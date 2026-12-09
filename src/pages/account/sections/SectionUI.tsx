import type { ReactNode } from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductThumbnail } from "../../../components/products/ProductThumbnail";
import type { AccountEntry } from "../../../data/accountActivity";
import { amountInWon } from "../../../data/commerce";
import { orderBikePhotoFraming } from "../../../data/orderBikePhotoFraming";
import { products, formatProductPrice } from "../../../data/products";
import { path } from "./sectionNavigation";

export function Empty({ message, to, label }: { message: string; to?: string; label?: string }) {
    return <div className="my-account__empty"><p>{message}</p>{to && <Link className="my-account__button" to={to}>{label} <ArrowRight size={14} /></Link>}</div>;
}

export function Photo({ image, title }: { image?: string; title: string }) {
    return <div className="my-account__photo">{image ? <img src={image} alt={title} loading="lazy" /> : <UserRound size={24} aria-hidden="true" />}</div>;
}

export function OrderBikePhoto({ image, title }: { image?: string; title: string }) {
    const base = import.meta.env.BASE_URL;
    const framing = image?.startsWith(base) ? orderBikePhotoFraming[image.slice(base.length)] : undefined;
    if (!image) return <Photo title={title} />;
    if (!framing) return <div className="my-account__photo"><ProductThumbnail src={image} alt={title} /></div>;

    const [width, left, top, right, bottom] = framing;
    const scale = 84 / Math.max(right - left, bottom - top);
    return <div className="my-account__photo my-account__photo--framed">
        <img src={image} alt={title} loading="lazy" style={{
            width: width * scale + "%",
            left: 50 - (left + right) * scale / 2 + "%",
            top: 50 - (top + bottom) * scale / 2 + "%",
        }} />
    </div>;
}

export function PhotoGrid({ entries, controls }: { entries: AccountEntry[]; controls?: (entry: AccountEntry) => ReactNode }) {
    return <div className="my-account__cards">{entries.map((entry) => {
        const product = products.find(({ id }) => id === entry.productId);
        return <article key={entry.id}>
            {entry.href ? <Link to={entry.href}><Photo image={entry.image ?? product?.image} title={entry.title} /></Link> : <Photo image={entry.image ?? product?.image} title={entry.title} />}
            <h3>{entry.title}</h3>
            {entry.details && <p>{entry.details}</p>}
            {entry.cartItem ? <strong>{amountInWon(entry.cartItem.price)}</strong> : product && <strong>{formatProductPrice(product.price)}</strong>}
            {controls && <div className="my-account__actions">{controls(entry)}</div>}
        </article>;
    })}</div>;
}

export function Featured({ entry, section, label }: { entry: AccountEntry; section: string; label: string }) {
    return <div className="my-account__feature">
        <Photo image={entry.image} title={entry.title} />
        <div><h3>{entry.title}</h3><p>{entry.details}</p>{entry.cartItem && <strong>{amountInWon(entry.cartItem.price)}</strong>}
            <div className="my-account__actions"><Link className={`my-account__button${section === "builds" ? " my-account__button--danger" : ""}`} to={section === "finder" ? path("finder") : entry.href ?? path(section)} state={section === "builds" ? { savedBuild: entry.configuration } : undefined}>{label}</Link></div>
        </div>
    </div>;
}

export function FieldList({ fields }: { fields?: Record<string, string> }) {
    return <dl>{Object.entries(fields ?? {}).map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value || "미입력"}</dd></div>)}</dl>;
}
