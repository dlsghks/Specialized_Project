import { useState } from "react";
import { Link } from "react-router-dom";
import { studioPhotoProps } from "./removePhotoBackground";
import { fitEquipmentImage, isEquipmentImage } from "../../data/catalogEquipmentFraming";
import { catalogBikeTransform } from "../../data/catalogBikeFraming";
import { formatProductPrice } from "../../data/products";
import type { Product } from "../../data/productTypes";

type ProductCardProps = {
    product: Product;
    listDesign: boolean;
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

export function ProductCard({ product, listDesign, compared, compareDisabled, onCompare }: ProductCardProps) {
    const { id, name, detail, category, price, image } = product;
    const page = product.page;
    const defaultVariant = page?.colors?.find(({ name }) => name === page.defaultColor) ?? page?.colors?.[0];
    const [chosenColor, setChosenColor] = useState<string>();
    const variant = page?.colors?.find(({ name }) => name === chosenColor) ?? defaultVariant;
    const primaryPhoto = variant?.gallery?.[0] ?? defaultVariant?.gallery?.[0] ?? page?.gallery?.[0];
    const cardSource = primaryPhoto?.image ?? image;
    const cdnImage = cardSource?.startsWith("https://resources.specialized.com/") ? cardSource : undefined;
    const src = cdnImage ? cardImageUrl(cdnImage, 960) : cardSource;
    const srcSet = cdnImage ? cardWidths.map((width) => `${cardImageUrl(cdnImage, width)} ${width}w`).join(", ") : undefined;
    const fallback = primaryPhoto?.fallbackImage ?? (image !== cardSource ? image : undefined);
    const url = `/products/${id}`;
    const fitEquipment = isEquipmentImage(category);

    const compareChoice = <label className="catalog__compare-choice" data-selected={compared}>
        {compared && !listDesign ? "비교 중" : "비교"}
        <input type="checkbox" aria-label={`${name} 비교 선택`} checked={compared} disabled={compareDisabled}
            onChange={(event) => onCompare(id, event.target.checked)} />
    </label>;
    const discount = product.listPrice && price !== null && product.listPrice > price ? product.listPrice : null;
    const displayPrice = formatProductPrice(price, page?.priceFrom);

    return (
        <li className={listDesign ? "catalog__tile" : undefined}>
            <Link to={url} className="catalog__photo" aria-label={`${name} 이미지로 상세 보기`} tabIndex={-1} data-image={!!src} data-equipment={fitEquipment || undefined}>
                {src ? <img key={src} src={src} srcSet={srcSet} sizes={srcSet ? cardSizes : undefined} crossOrigin={fitEquipment && cdnImage ? "anonymous" : undefined} alt="" loading="lazy" decoding="async" style={{ transform: catalogBikeTransform(id) }}
                    onLoad={(event) => {
                        if (fitEquipment) fitEquipmentImage(event.currentTarget, category, id);
                        else if (primaryPhoto?.preserveForeground) studioPhotoProps(primaryPhoto).onLoad(event);
                    }}
                    data-preparing-photo={primaryPhoto?.preserveForeground ? true : undefined}
                    onError={({ currentTarget }) => {
                        if (fitEquipment && currentTarget.crossOrigin && !currentTarget.dataset.corsRetry) {
                            currentTarget.dataset.corsRetry = "true";
                            currentTarget.removeAttribute("crossorigin");
                            currentTarget.src = src ?? "";
                            return;
                        }
                        if (!fallback || currentTarget.getAttribute("src") === fallback) return;
                        currentTarget.removeAttribute("srcset");
                        currentTarget.style.transform = catalogBikeTransform(id, true) ?? "";
                        currentTarget.src = fallback;
                    }} /> : <>제품 이미지<span aria-hidden="true">● ● ●</span></>}
            </Link>
            {listDesign ? <>
                <div className="catalog__tile-overlay">
                    <span>{page?.badge || product.grade || undefined}</span>
                    {compareChoice}
                </div>
                <div className="catalog__tile-content">
                    {page?.colors && page.colors.length > 0 && <div className="catalog__tile-colors" aria-label="상품 색상">
                        {page.colors.map((color) => <button key={color.name} type="button" aria-label={color.name}
                            title={color.name} aria-pressed={color === variant} style={{ background: color.swatch }}
                            onClick={() => setChosenColor(color.name)} />)}
                    </div>}
                    <h2><Link to={url}>{name}</Link></h2>
                    <p>{page?.subtitle ?? detail ?? category}</p>
                    <div className="catalog__tile-price"><small>판매가</small><strong>{displayPrice}</strong>
                        {discount && <del>{formatProductPrice(discount)}</del>}</div>
                </div>
            </> : <>
                <div className="catalog__card-heading"><h2><Link to={url}>{name}</Link></h2>{compareChoice}</div>
                <p>{detail ?? category} · {displayPrice}{discount && <> <del>{formatProductPrice(discount)}</del></>}</p>
            </>}
        </li>
    );
}
