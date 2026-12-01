import { Link } from "react-router-dom";
import { studioPhotoProps } from "./removePhotoBackground";
import { catalogBikeTransform } from "../../data/catalogBikeFraming";
import { formatProductPrice } from "../../data/products";
import type { Product } from "../../data/productTypes";

type ProductCardProps = {
    product: Product;
    compared: boolean;
    compareDisabled: boolean;
    onCompare: (id: string, checked: boolean) => void;
};

const cardWidths = [480, 960, 1440, 1920];
const cardSizes = "auto, (max-width: 760px) 50vw, 25vw";

function cardImageUrl(source: string, width: number) {
    const image = new URL(source);
    image.searchParams.set("w", String(width));
    image.searchParams.delete("h");
    image.searchParams.set("fm", "webp");
    return image.href;
}

export function ProductCard({ product, compared, compareDisabled, onCompare }: ProductCardProps) {
    const { id, name, detail, category, price, image } = product;
    const page = product.page;
    const defaultVariant = page?.colors?.find(({ name }) => name === page.defaultColor) ?? page?.colors?.[0];
    const primaryPhoto = defaultVariant?.gallery?.[0] ?? page?.gallery?.[0];
    const cardSource = primaryPhoto?.image ?? image;
    const cdnImage = cardSource?.startsWith("https://resources.specialized.com/") ? cardSource : undefined;
    const src = cdnImage ? cardImageUrl(cdnImage, 960) : cardSource;
    const srcSet = cdnImage ? cardWidths.map((width) => `${cardImageUrl(cdnImage, width)} ${width}w`).join(", ") : undefined;
    const fallback = primaryPhoto?.fallbackImage ?? (image !== cardSource ? image : undefined);
    const url = `/products/${id}`;

    return (
        <li>
            <Link to={url} className="catalog__photo" aria-label={`${name} 이미지로 상세 보기`} tabIndex={-1} data-image={!!src}>
                {src ? <img src={src} srcSet={srcSet} sizes={srcSet ? cardSizes : undefined} alt="" loading="lazy" decoding="async" style={{ transform: catalogBikeTransform(id) }}
                    onLoad={primaryPhoto?.preserveForeground ? studioPhotoProps(primaryPhoto).onLoad : undefined}
                    data-preparing-photo={primaryPhoto?.preserveForeground ? true : undefined}
                    onError={({ currentTarget }) => {
                        if (!fallback || currentTarget.getAttribute("src") === fallback) return;
                        currentTarget.removeAttribute("srcset");
                        currentTarget.style.transform = catalogBikeTransform(id, true) ?? "";
                        currentTarget.src = fallback;
                    }} /> : <>제품 이미지<span aria-hidden="true">● ● ●</span></>}
            </Link>
            <div className="catalog__card-heading">
                <h2><Link to={url}>{name}</Link></h2>
                <label className="catalog__compare-choice" data-selected={compared}>
                    {compared ? "비교 중" : "비교"}
                    <input type="checkbox" aria-label={`${name} 비교 선택`} checked={compared} disabled={compareDisabled}
                        onChange={(event) => onCompare(id, event.target.checked)} />
                </label>
            </div>
            <p>{detail ?? category} · {formatProductPrice(price, product.page?.priceFrom)}{product.listPrice && price !== null && product.listPrice > price && <> <del>{formatProductPrice(product.listPrice)}</del></>}</p>
        </li>
    );
}
