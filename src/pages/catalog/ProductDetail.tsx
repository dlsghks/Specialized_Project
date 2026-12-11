import { CheckoutPrompt } from "../../components/commerce/CheckoutPrompt";
import { catalogCartItem } from "../../data/commerce/catalogCartItem";
import { Heart, Share } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CartAddedDrawer } from "../../components/commerce/CartAddedDrawer";
import type { PickupStore } from "../../components/commerce/PickupStoreDialog";
import { ProductFulfillment } from "../../components/products/ProductFulfillment";
import { ProductGallery } from "../../components/products/ProductGallery";
import { ProductDetailSections } from "../../components/products/ProductDetailSections";
import { getAccountUser, readAccountList, saveAccountEntry, writeAccountList } from "../../data/accountActivity";
import { addCartItem, useShop, type CartItem, type ShippingMethod } from "../../data/commerce";
import { originalProductGallery } from "../../data/figmaProductPhotos";
import { frameColorGallery } from "../../data/productColorFraming";
import { bikes, formatProductPrice, products } from "../../data/products";
import { showcaseProductIds } from "../../data/showcaseProducts";
import { productDetailPage } from "../../data/verifiedProductOptions";
import { getRiderReviews } from "../../data/riderReviews";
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
    const colorIndex = Math.max(0, page?.colors?.findIndex((color: { name: string }) => color.name === colorName) ?? 0);
    return <ProductDetailView key={`${product.id}:${colorIndex}`} product={product} page={page} initialColor={colorIndex} />;
}

function ProductDetailView({ product, page, initialColor }: { product: Product; page?: ProductDetailData; initialColor: number }) {
    const { hash, pathname, search } = useLocation();
    const navigate = useNavigate();
    const { member, loading: shopLoading } = useShop();
    const orderDialog = useRef<HTMLDialogElement>(null);
    const purchasePending = useRef(false);
    const purchaseRow = useRef<HTMLDivElement>(null);
    const purchaseActions = useRef<HTMLDivElement>(null);
    const [stickyPurchase, setStickyPurchase] = useState(false);
    useEffect(() => {
        const update = () => {
            const row = purchaseRow.current;
            const header = document.querySelector(".site-header");
            setStickyPurchase(Boolean(row && row.getBoundingClientRect().bottom <= (header?.getBoundingClientRect().bottom ?? 0)));
        };
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        const observer = new ResizeObserver(update);
        if (purchaseRow.current) observer.observe(purchaseRow.current);
        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, []);
    const colors = page?.colors ?? [];
    const [colorIndex, setColorIndex] = useState(initialColor);
    const [galleryVersion, setGalleryVersion] = useState(0);
    const [shipping, setShipping] = useState<ShippingMethod>(page?.pickupOnly ? "pickup" : "delivery");
    const [store, setStore] = useState<PickupStore | null>(null);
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
                navigate("/login", { state: { returnTo: pathname + search } });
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
    const premium = page?.presentation === "premium" || [product.name, product.grade, page?.badge].some((value) =>
        /^(?:s[-– ]?works|에스웍스)(?:\b|\s|$)/i.test(value ?? "")
    );
    // One product-ID-filtered list drives both the count and the preview cards.
    const [productReviews, setProductReviews] = useState(() =>
        getRiderReviews().filter(review => review.productId === product.id),
    );
    useEffect(() => {
        const refresh = () => setProductReviews(getRiderReviews().filter(review => review.productId === product.id));
        const onStorage = (event: StorageEvent) => {
            if (event.key === "specialized-rider-reviews" || event.key === null) refresh();
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("focus", refresh);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("focus", refresh);
        };
    }, [product.id]);
    const showReviews = premium || !!page?.reviews || productReviews.length > 0;
    const color = colors[colorIndex];
    const sizes = color?.sizes ?? page?.sizes ?? [];
    const gallery = originalProductGallery(frameColorGallery(product.id, color?.name,
        color?.gallery ?? page?.gallery ?? (product.image ? [{ label: "제품 사진", image: product.image, removeBackground: true }] : [])));
    const purchaseUrl = color?.purchaseUrl ?? page?.purchaseUrl;
    const customModel = Object.entries(showcaseProductIds).find(([, id]) => id === product.id)?.[0];
    const canPurchase = product.price !== null;
    const needsSize = sizes.length > 0 && size === null;
    const summary = [color?.name, sizes.length ? size ?? "사이즈 미선택" : null, shipping === "pickup" ? "매장 수령" : "집으로 수령"]
        .filter((value) => value != null).join(" / ");

    useLayoutEffect(() => {
        const section = hash ? document.getElementById(hash.slice(1)) : null;
        if (section) section.scrollIntoView();
        else window.scrollTo(0, 0);
    }, [hash]);

    const purchaseScroll = useRef<AbortController | null>(null);
    useEffect(() => () => purchaseScroll.current?.abort(), []);

    const selectSize = (value: ProductSize) => {
        setSize(value);
        setPurchaseStatus("");
        purchaseScroll.current?.abort();
        const controller = new AbortController();
        purchaseScroll.current = controller;
        const { signal } = controller;
        requestAnimationFrame(() => {
            const actions = purchaseActions.current;
            if (!actions || signal.aborted) return;
            const launcher = document.querySelector(".ai-assistant__launcher");
            const bounds = launcher?.getBoundingClientRect();
            let limit = window.innerHeight;
            if (launcher && bounds?.height) {
                // Reserve the TOP button's slot too, since it can appear mid-scroll.
                const gap = parseFloat(getComputedStyle(launcher).getPropertyValue("--assistant-button-gap")) || 0;
                limit = bounds.top - bounds.height - gap;
            }
            const distance = actions.getBoundingClientRect().bottom + 24 - limit;
            if (distance <= 0) return;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                window.scrollBy({ top: distance, behavior: "instant" });
                return;
            }

            const start = window.scrollY;
            const duration = Math.min(650, 360 + distance * 0.5);
            const started = performance.now();
            const stop = () => controller.abort();
            for (const event of ["wheel", "touchstart", "pointerdown", "keydown", "resize"]) {
                window.addEventListener(event, stop, { passive: true, signal });
            }
            const animate = (now: number) => {
                if (signal.aborted) return;
                const progress = Math.min(1, Math.max(0, (now - started) / duration));
                const eased = progress * progress * (3 - 2 * progress);
                window.scrollTo({ top: start + distance * eased, behavior: "instant" });
                if (progress < 1) requestAnimationFrame(animate);
                else stop();
            };
            requestAnimationFrame(animate);
        });
    };

    const returnToOption = () => {
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };

    const shareProduct = async () => {
        setWishFeedback("");
        const url = new URL(window.location.href);
        url.hash = "";
        if (color) url.searchParams.set("color", color.name);
        try {
            if (navigator.share) await navigator.share({ title: product.name, url: url.href });
            else {
                await navigator.clipboard.writeText(url.href);
                setWishFeedback("상품 링크를 복사했어요.");
            }
        } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) setWishFeedback("상품 링크를 공유하지 못했어요.");
        }
    };

    const showGeometry = () => {
        if (!geometryPanel.current) return;
        geometryPanel.current.open = true;
        geometryPanel.current.scrollIntoView();
    };

    const directItem = canPurchase && product.price !== null && !needsSize
        ? catalogCartItem(product, color?.name, size, shipping, gallery[0]?.image, store) : undefined;
    const checkout = directItem && { buyNowId: directItem.id, shipping, store };

    const addProduct = async (buyNow: boolean, guestConfirmed = false) => {
        if (!directItem || !checkout || purchasePending.current) return;
        if (buyNow && !member && !guestConfirmed) {
            orderDialog.current?.showModal();
            return;
        }
        purchasePending.current = true;
        setAdding(true);
        setPurchaseStatus("");
        try {
            const item = directItem;
            await addCartItem(item, buyNow);
            if (buyNow) navigate("/checkout", { state: checkout });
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
                badge={page?.badge ?? (premium ? "S-Works" : product.category)}
                category={premium || !page?.badge ? undefined : [product.category, product.model].filter(Boolean).join(" / ")}
                colorName={color?.name} gallery={gallery}
                actions={<>
                    <button type="button" aria-label={wished ? "위시리스트에서 삭제" : "위시리스트에 저장"} aria-pressed={wished} onClick={() => void toggleWishlist()}>
                        <Heart size={18} fill={wished ? "currentColor" : "none"} aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="상품 공유" onClick={() => void shareProduct()}><Share size={18} aria-hidden="true" /></button>
                    {wishFeedback && <p role="status">{wishFeedback}</p>}
                </>} />

            <section className="product-order product-detail__content" aria-labelledby="product-name">
                <div className="product-options">
                    <div id="product-option-color">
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
                    <div className="product-options__size" id="product-option-size">
                        {sizes.length > 0 ? <>
                            <div className="product-options__heading">
                                <h2>사이즈</h2>
                                {!!page?.geometry?.rows.length && <Link className="product-options__guide" to="/bike-finder">나의 사이즈 알아보기</Link>}
                                {!!page?.geometry?.rows.length && <button type="button" className="product-options__guide" onClick={showGeometry}>사이즈 가이드</button>}
                            </div>
                            <div className="product-options__choices product-options__sizes">
                                {sizes.map(({ value, available }) => (
                                    <button key={value} type="button" disabled={available === false} aria-pressed={value === size}
                                        onClick={() => selectSize(value)}>{value}</button>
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
                        {showReviews && <a className="product-order__review-link" href="#product-reviews">리뷰 {productReviews.length}개</a>}
                    </div>
                </div>
                <ProductFulfillment value={shipping} size={size} needsSize={needsSize} onChange={setShipping} store={store} onStoreChange={setStore} />
                <div className="product-purchase" ref={purchaseRow}>
                    <div>
                        <h2>{summary ? "선택 요약" : "구매 안내"}</h2>
                        {summary && <p>{summary}</p>}
                        {!canPurchase && <p>가격 미등록 상품입니다.</p>}
                    </div>
                    <div className="product-purchase__actions" ref={purchaseActions}>
                        {customModel ? <Link to={`/customize/${customModel}`}>3D 커스텀</Link> :
                            bikes.includes(product) && <button type="button" disabled title="이 상품은 3D 커스텀을 지원하지 않아요.">3D 커스텀</button>}
                        <button type="button" disabled={!canPurchase || needsSize || adding} onClick={() => { void addProduct(false); }}>장바구니 담기</button>
                        <button className="product-purchase__buy" type="button" disabled={!canPurchase || needsSize || adding || shopLoading}
                            onClick={() => { void addProduct(true); }}>바로 구매</button>
                    </div>
                    {purchaseStatus && (
                        <p className="product-purchase__status" role="status">
                            상품을 담지 못했어요. 다시 시도해 주세요.
                        </p>
                    )}
                </div>
            </section>

            {stickyPurchase && <aside className="product-sticky-purchase" aria-label="고정 구매 바">
                <strong className="product-sticky-purchase__name">{product.name}</strong>
                <div className="product-sticky-purchase__summary"><strong>선택 요약</strong><span className="product-sticky-purchase__options">
                    {color && <><button type="button" onClick={returnToOption} aria-label={`컬러 변경: ${color.name}`}>{color.name}</button><span aria-hidden="true"> / </span></>}
                    {sizes.length > 0 && <><button type="button" onClick={returnToOption} aria-label="사이즈 변경">{size === null ? "사이즈 미선택" : `사이즈 ${size}`}</button><span aria-hidden="true"> / </span></>}
                    <button type="button" onClick={returnToOption} aria-label="수령 방식 변경">{shipping === "pickup" ? "매장 수령" : "집으로 수령"}</button>
                </span></div>
                <strong className="product-sticky-purchase__price">{formatProductPrice(product.price, page?.priceFrom)}</strong>
                <div className="product-sticky-purchase__actions">
                    <button type="button" disabled={!canPurchase || needsSize || adding} onClick={() => { void addProduct(false); }}>장바구니 담기</button>
                    <button type="button" className="product-sticky-purchase__buy" disabled={!canPurchase || needsSize || adding || shopLoading} onClick={() => { void addProduct(true); }}>바로 구매</button>
                </div>
                {purchaseStatus && <span className="product-sticky-purchase__error" role="status">상품을 담지 못했어요. 다시 시도해 주세요.</span>}
            </aside>}
            {!member && directItem && checkout && <CheckoutPrompt dialog={orderDialog} checkout={checkout}
                directItem={directItem} onGuest={() => {
                    orderDialog.current?.close();
                    void addProduct(true, true);
                }} />}
            {addedItem && <CartAddedDrawer item={addedItem} isBike={bikes.includes(product)} store={shipping === "pickup" ? store : null} onClose={() => setAddedItem(null)} />}
            <ProductDetailSections product={product} page={page} detailsUrl={purchaseUrl} size={size} premium={premium} geometryPanel={geometryPanel} matchingReviews={productReviews} showReviews={showReviews} />
        </article>
    );
}
