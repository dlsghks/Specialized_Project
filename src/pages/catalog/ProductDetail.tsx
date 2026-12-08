import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CartAddedDrawer } from "../../components/commerce/CartAddedDrawer";
import { ProductGallery } from "../../components/products/ProductGallery";
import { ProductDetailSections } from "../../components/products/ProductDetailSections";
import { getAccountUser, readAccountList, saveAccountEntry, writeAccountList } from "../../data/accountActivity";
import { addCartItem, type CartItem } from "../../data/commerce";
import { frameColorGallery } from "../../data/productColorFraming";
import { bikes, formatProductPrice, products } from "../../data/products";
import { productDetailPage } from "../../data/verifiedProductOptions";
import type { Product, ProductDetailData, ProductSize } from "../../data/productTypes";
import { NotFound } from "../errors/NotFound";
import "../../styles/pages/ProductDetail.scss";

export function ProductDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const product = products.find((entry) => entry.id === id);

    if (!product) return <NotFound />;
    const page = productDetailPage(product);
    const colorName = params.get("color") ?? page?.defaultColor;
    const colorIndex = Math.max(0, page?.colors?.findIndex(({ name }) => name === colorName) ?? 0);
    return <ProductDetailView key={`${product.id}:${colorIndex}`} product={product} page={page} initialColor={colorIndex} />;
}

function ProductDetailView({ product, page, initialColor }: { product: Product; page?: ProductDetailData; initialColor: number }) {
    const { hash } = useLocation();
    const navigate = useNavigate();
    const purchasePending = useRef(false);
    const colors = page?.colors ?? [];
    const [colorIndex, setColorIndex] = useState(initialColor);
    const [galleryVersion, setGalleryVersion] = useState(0);
    const [size, setSize] = useState<ProductSize | null>(null);
    const [purchaseStatus, setPurchaseStatus] = useState("");
    const [addedItem, setAddedItem] = useState<CartItem | null>(null);
    const [adding, setAdding] = useState(false);
    const [wished, setWished] = useState(false);
    const [wishFeedback, setWishFeedback] = useState("");
    const detailEntry = { id: product.id, productId: product.id, title: product.name,
        image: product.image, details: product.category, href: `/products/${product.id}` };

    useEffect(() => {
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            setWished(readAccountList(user.uid, "wishlist").some(({ id }) => id === product.id));
            saveAccountEntry(user.uid, "recent", {
                id: product.id, productId: product.id, title: product.name, image: product.image,
                details: product.category, href: `/products/${product.id}`, date: new Date().toISOString(),
            }, 24);
        }).catch(() => {});
        return () => { active = false; };
    }, [product]);

    async function toggleWishlist() {
        try {
            const account = await getAccountUser();
            if (!account) {
                navigate("/login", { state: { returnTo: `/products/${product.id}` } });
                return;
            }
            const list = readAccountList(account.uid, "wishlist");
            if (list.some(({ id }) => id === product.id)) {
                writeAccountList(account.uid, "wishlist", list.filter(({ id }) => id !== product.id));
                setWished(false);
            } else {
                saveAccountEntry(account.uid, "wishlist", { ...detailEntry, date: new Date().toISOString() });
                setWished(true);
            }
            setWishFeedback("");
        } catch { setWishFeedback("위시리스트를 변경하지 못했어요."); }
    }

    const geometryPanel = useRef<HTMLDetailsElement>(null);
    const premium = [product.name, product.grade, page?.badge].some((value) =>
        /^(?:s[-– ]?works|에스웍스)(?:\b|\s|$)/i.test(value ?? "")
    );
    const color = colors[colorIndex];
    const sizes = color?.sizes ?? page?.sizes ?? [];
    const gallery = frameColorGallery(product.id, color?.name,
        color?.gallery ?? page?.gallery ?? (product.image ? [{ label: "제품 사진", image: product.image, removeBackground: true }] : []));
    const purchaseUrl = color?.purchaseUrl ?? page?.purchaseUrl;
    const canPurchase = product.price !== null;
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
            const item: CartItem = {
                id,
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                image: gallery[0]?.image,
                pickupOnly: page?.pickupOnly,
                options: [color ? `색상 ${color.name}` : "", size === null ? "" : `사이즈 ${size}`].filter(Boolean),
            };
            await addCartItem(item, buyNow);
            if (buyNow) navigate("/checkout", { state: { buyNowId: id } });
            else setAddedItem({ ...item, image: gallery[0]?.fallbackImage ?? item.image ?? product.image });
        } catch {
            setPurchaseStatus("error");
        } finally {
            purchasePending.current = false;
            setAdding(false);
        }
    };

    return (
        <article className="product-detail" data-line={premium ? "s-works" : "standard"}>
            <ProductGallery key={galleryVersion} name={product.name} subtitle={page?.subtitle ?? product.detail ?? product.category}
                badge={premium ? "S-Works" : page?.badge ?? product.category} colorName={color?.name} gallery={gallery} />

            <section className="product-order product-detail__content" aria-labelledby="product-name">
                <div className="product-options">
                    <div>
                        {color ? <>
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
                        </> : <div className="product-options__heading"><h2>컬러</h2><p>선택 옵션 미등록</p></div>}
                    </div>
                    <div className="product-options__size">
                        {sizes.length > 0 ? <>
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
                        </> : <div className="product-options__heading"><h2>사이즈</h2><p>선택 옵션 미등록</p></div>}
                    </div>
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
                        {page?.officialPriceReference && <p>표시 가격과 재고는 달라질 수 있어요. 최신 정보는 공식몰에서 확인해 주세요.</p>}
                        {!canPurchase && <p>가격이 등록되면 장바구니와 바로 구매를 이용할 수 있어요.</p>}
                        {canPurchase && needsSize && <p>장바구니에 담거나 구매하려면 사이즈를 선택해 주세요.</p>}
                        {canPurchase && <p>{page?.priceFrom ? "가상 주문에는 표시된 시작가가 적용됩니다." : "장바구니와 바로 구매는 가상 주문 기능입니다."}</p>}
                        {purchaseUrl && <a className="product-purchase__official" href={purchaseUrl} target="_blank" rel="noreferrer">공식몰에서 구매</a>}
                    </div>
                    <div className="product-purchase__actions">
                        <button type="button" disabled={!canPurchase || needsSize || adding} onClick={() => { void addProduct(false); }}>장바구니 담기</button>
                        <button className="product-purchase__buy" type="button" disabled={!canPurchase || needsSize || adding}
                            onClick={() => { void addProduct(true); }}>바로 구매</button>
                    </div>
                    <button className="product-purchase__wish" type="button" aria-pressed={wished} onClick={() => void toggleWishlist()}>{wished ? "위시리스트에서 삭제" : "위시리스트에 저장"}</button>
                    {wishFeedback && <p role="alert">{wishFeedback}</p>}
                    {purchaseStatus && (
                        <p className="product-purchase__status" role="status">
                            상품을 담지 못했어요. 다시 시도해 주세요.
                        </p>
                    )}
                </div>
            </section>

            {addedItem && <CartAddedDrawer item={addedItem} isBike={bikes.includes(product)} onClose={() => setAddedItem(null)} />}
            <ProductDetailSections product={product} page={page} variant={color} size={size} geometryPanel={geometryPanel} />
        </article>
    );
}
