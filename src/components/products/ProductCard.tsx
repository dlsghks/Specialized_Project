import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { removePhotoBackground } from "./removePhotoBackground";
import { fitCatalogImage } from "../../data/catalogPhotoFraming";
import { catalogBikeTransform } from "../../data/catalogBikeFraming";
import { formatProductPrice } from "../../data/products";
import type { Product } from "../../data/productTypes";
import "../../styles/components/products/ProductCard.scss";

type ProductCardProps = {
    product: Product;
    compared?: boolean;
    compareDisabled?: boolean;
    /** 없으면 비교 체크를 보여주지 않는다 (예: 검색 팝업 미리보기). */
    onCompare?: (id: string, checked: boolean) => void;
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

export function ProductCard({ product, compared = false, compareDisabled = false, onCompare }: ProductCardProps) {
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
    const photo = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const current = photo.current;
        const slot = current?.parentElement;
        if (!current || !slot) return;
        const observer = new ResizeObserver(() => {
            if (current.complete && current.naturalWidth) fitCatalogImage(current, category);
        });
        observer.observe(slot);
        return () => observer.disconnect();
    }, [src, category]);

    const compareChoice = onCompare && <label className="catalog__compare-choice" data-selected={compared}>
        비교
        <input type="checkbox" aria-label={`${name} 비교 선택`} checked={compared} disabled={compareDisabled}
            onChange={(event) => onCompare(id, event.target.checked)} />
    </label>;
    const discount = product.listPrice && price !== null && product.listPrice > price ? product.listPrice : null;
    const displayPrice = formatProductPrice(price, page?.priceFrom);

    return (
        <li className="catalog__tile">
            <Link to={url} className="catalog__photo" aria-label={`${name} 이미지로 상세 보기`} tabIndex={-1} data-image={!!src}>
                {src ? <img key={src} ref={photo} src={src} srcSet={srcSet} sizes={srcSet ? cardSizes : undefined} crossOrigin={cdnImage ? "anonymous" : undefined} alt="" loading="lazy" decoding="async" style={{ transform: catalogBikeTransform(id) }}
                    onLoad={({ currentTarget }) => {
                        if (primaryPhoto?.preserveForeground && !currentTarget.src.startsWith("data:")) {
                            let transparent: string | undefined;
                            try { transparent = removePhotoBackground(currentTarget, true); } catch { /* An external image may disallow pixel access. */ }
                            if (transparent) {
                                currentTarget.removeAttribute("srcset");
                                currentTarget.src = transparent;
                                return;
                            }
                        }
                        if (!fitCatalogImage(currentTarget, category)) {
                            const isFallback = currentTarget.getAttribute("src") === fallback;
                            if (!isFallback && primaryPhoto?.fallbackImage === fallback && fallback?.startsWith(import.meta.env.BASE_URL + "images/")) {
                                currentTarget.removeAttribute("srcset");
                                currentTarget.src = fallback;
                                return;
                            }
                            currentTarget.style.transform = catalogBikeTransform(id, isFallback) ?? "scale(.8)";
                        }
                    }}
                    onError={({ currentTarget }) => {
                        if (currentTarget.crossOrigin && !currentTarget.dataset.corsRetry) {
                            currentTarget.dataset.corsRetry = "true";
                            currentTarget.removeAttribute("crossorigin");
                            if (fallback && fallback !== src) {
                                currentTarget.removeAttribute("srcset");
                                currentTarget.src = fallback;
                            } else {
                                currentTarget.src = src ?? "";
                            }
                            return;
                        }
                        if (!fallback || currentTarget.getAttribute("src") === fallback) return;
                        currentTarget.removeAttribute("srcset");
                        currentTarget.src = fallback;
                    }} /> : <>제품 이미지<span aria-hidden="true">● ● ●</span></>}
            </Link>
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
        </li>
    );
}
