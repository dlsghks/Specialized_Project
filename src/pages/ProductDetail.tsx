import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ProductGallery } from "../components/products/ProductGallery";
import { ProductDetailSections } from "../components/products/ProductDetailSections";
import { addCartItem } from "../data/commerce";
import { formatProductPrice, products } from "../data/products";
import type { Product, ProductSize } from "../data/productTypes";
import { NotFound } from "./NotFound";
import "../styles/pages/ProductDetail.scss";

export function ProductDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const product = products.find((entry) => entry.id === id);

    if (!product) return <NotFound />;
    const colorName = params.get("color") ?? product.page?.defaultColor;
    const colorIndex = Math.max(0, product.page?.colors?.findIndex(({ name }) => name === colorName) ?? 0);
    return <ProductDetailView key={`${product.id}:${colorIndex}`} product={product} initialColor={colorIndex} />;
}

function ProductDetailView({ product, initialColor }: { product: Product; initialColor: number }) {
    const { hash } = useLocation();
    const navigate = useNavigate();
    const purchasePending = useRef(false);
    const page = product.page;
    const colors = page?.colors ?? [];
    const [colorIndex, setColorIndex] = useState(initialColor);
    const [galleryVersion, setGalleryVersion] = useState(0);
    const [size, setSize] = useState<ProductSize | null>(null);
    const [purchaseStatus, setPurchaseStatus] = useState<"" | "added" | "error">("");
    const [adding, setAdding] = useState(false);
    const geometryPanel = useRef<HTMLDetailsElement>(null);
    const color = colors[colorIndex];
    const sizes = color?.sizes ?? page?.sizes ?? [];
    const gallery = color?.gallery ?? page?.gallery ?? (product.image ? [{ label: "제품 사진", image: product.image, removeBackground: true }] : []);
    const purchaseUrl = color?.purchaseUrl ?? page?.purchaseUrl;
    const canPurchase = product.price !== null && !page?.officialPurchaseOnly;
    const needsSize = sizes.length > 0 && size === null;
    const summary = [color?.name, sizes.length ? size ?? "사이즈 미선택" : null, page?.pickupOnly ? "매장 수령" : null]
        .filter((value) => value != null).join(" / ");

    useLayoutEffect(() => {
        const section = hash ? document.getElementById(hash.slice(1)) : null;
        if (section) section.scrollIntoView();
        else window.scrollTo(0, 0);
    }, [hash]);

    const showGeometry = () => {
        if (!geometryPanel.current) return;
        geometryPanel.current.open = true;
        geometryPanel.current.scrollIntoView();
    };

    const addProduct = async (buyNow: boolean) => {
        if (!canPurchase || product.price === null || needsSize || purchasePending.current) return;
        purchasePending.current = true;
        setAdding(true);
        setPurchaseStatus("");
        const id = JSON.stringify([product.id, color?.name, size]);
        try {
            await addCartItem({
                id,
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                image: gallery[0]?.image,
                pickupOnly: page?.pickupOnly,
                options: [color ? `색상 ${color.name}` : "", size === null ? "" : `사이즈 ${size}`].filter(Boolean),
            }, buyNow);
            if (buyNow) navigate("/checkout", { state: { buyNowId: id } });
            else setPurchaseStatus("added");
        } catch {
            setPurchaseStatus("error");
        } finally {
            purchasePending.current = false;
            setAdding(false);
        }
    };

    return (
        <article className="product-detail">
            <ProductGallery key={galleryVersion} name={product.name} subtitle={page?.subtitle ?? product.detail ?? product.category}
                badge={page?.badge} colorName={color?.name} gallery={gallery} />

            <section className="product-order product-detail__content" aria-labelledby="product-name">
                <div className="product-options">
                    {color && (
                        <div>
                            <div className="product-options__heading"><h2>컬러</h2><p>{color.name}</p></div>
                            <div className="product-options__choices">
                                {colors.map(({ name, swatch }, index) => (
                                    <button key={name} type="button" className="product-options__swatch"
                                        aria-label={name} aria-pressed={colorIndex === index} style={{ background: swatch }}
                                        onClick={() => {
                                            setColorIndex(index);
                                            const nextSizes = colors[index].sizes ?? page?.sizes ?? [];
                                            if (!nextSizes.some(({ value, available }) => value === size && available !== false)) setSize(null);
                                            setGalleryVersion((current) => current + 1);
                                            setPurchaseStatus("");
                                        }} />
                                ))}
                            </div>
                        </div>
                    )}
                    {sizes.length > 0 && (
                        <div className="product-options__size">
                            <div className="product-options__heading">
                                <h2>사이즈</h2>
                                {!!page?.geometry?.rows.length && <button type="button" className="product-options__guide" onClick={showGeometry}>사이즈 가이드</button>}
                            </div>
                            <div className="product-options__choices product-options__sizes">
                                {sizes.map(({ value, available }) => (
                                    <button key={value} type="button" disabled={available === false} aria-pressed={value === size}
                                        onClick={() => { setSize(value); setPurchaseStatus(""); }}>{value}</button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="product-order__price">
                        {product.listPrice && product.price !== null && product.listPrice > product.price && (
                            <p className="product-order__discount">
                                <del>{formatProductPrice(product.listPrice)}</del>
                                <span>{Math.round((1 - product.price / product.listPrice) * 100)}% 할인</span>
                            </p>
                        )}
                        <strong>{formatProductPrice(product.price, page?.priceFrom)}</strong>
                        {page?.reviews && <a href="#product-reviews">라이더 구매 후기</a>}
                    </div>
                </div>
                {page?.pickupOnly && (
                    <div className="product-fulfillment">
                        <fieldset>
                            <legend>배송 방법</legend>
                            <div className="product-fulfillment__choices">
                                <button type="button" disabled>집으로 수령</button>
                                <button type="button" aria-pressed="true">매장 수령</button>
                            </div>
                        </fieldset>
                        <div className="product-fulfillment__store">
                            <div><strong>대리점에서 수령하기</strong><p>매장별 재고와 수령 가능 여부를 확인해 보세요.</p></div>
                            <Link to="/dealers">가까운 매장 찾기</Link>
                        </div>
                    </div>
                )}
                <div className="product-purchase">
                    <div>
                        <h2>{summary ? "선택 요약" : "구매 안내"}</h2>
                        {summary && <p>{summary}</p>}
                        {page?.officialPurchaseOnly && <p>11월 30일 공식몰 표시가 기준입니다. 최신 가격과 재고는 공식몰에서 확인해 주세요.</p>}
                        {page?.priceFrom && <p>가상 주문에는 표시된 시작가가 적용됩니다.</p>}
                        {purchaseUrl && <a className="product-purchase__official" href={purchaseUrl} target="_blank" rel="noreferrer">공식몰에서 구매</a>}
                    </div>
                    {!page?.officialPurchaseOnly && <div className="product-purchase__actions">
                        <button type="button" disabled={!canPurchase || needsSize || adding} onClick={() => { void addProduct(false); }}>장바구니 담기</button>
                        <button className="product-purchase__buy" type="button" disabled={!canPurchase || needsSize || adding}
                            onClick={() => { void addProduct(true); }}>바로 구매</button>
                    </div>}
                    {purchaseStatus && (
                        <p className="product-purchase__status" role="status">
                            {purchaseStatus === "added" ? <>장바구니에 담았어요. <Link to="/cart">장바구니 보기</Link></> : "상품을 담지 못했어요. 다시 시도해 주세요."}
                        </p>
                    )}
                </div>
            </section>

            {page && <ProductDetailSections page={page} size={size} geometryPanel={geometryPanel} />}
        </article>
    );
}
