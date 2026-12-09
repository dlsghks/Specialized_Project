import { OrderDialogClose } from "../../components/commerce/OrderDialogClose";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Store, Truck, X } from "lucide-react";
import { OrderItems, OrderPage, OrderTotals } from "../../components/commerce/OrderFlow";
import { ProductThumbnail } from "../../components/products/ProductThumbnail";
import { OrderCoupon } from "../../components/commerce/OrderCoupon";
import { PickupStoreDialog } from "../../components/commerce/PickupStoreDialog";
import { getAccountUser, readAccountList, writeAccountList, type AccountEntry } from "../../data/accountActivity";
import { calculateTotals, changeCartQuantity, maxQuantity, removeCartItems, useShop, type ShippingMethod } from "../../data/commerce";
import { customCartBuild } from "../customize/Customize";
import { products, won } from "../../data/products";

const recommendations = ["물통 케이지", "헬멧", "타이어", "안장"].flatMap((category) => {
    const product = products.find((item) => item.category === category && item.image && item.price !== null);
    return product ? [product] : [];
});

export function Cart() {
    const navigate = useNavigate();
    const { cart, loading: cartLoading, error: cartError } = useShop();
    const [excluded, setExcluded] = useState<string[]>([]);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [shipping, setShipping] = useState<ShippingMethod>("delivery");
    const [store, setStore] = useState("");
    const [coupon, setCoupon] = useState(false);
    const [wishlist, setWishlist] = useState<AccountEntry[]>([]);
    const [removeIds, setRemoveIds] = useState<string[]>([]);
    const [needsLogin, setNeedsLogin] = useState(false);
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const selected = cart.filter(({ id }) => !excluded.includes(id));
    const selectedIds = selected.map(({ id }) => id);
    const allSelected = cart.length > 0 && selected.length === cart.length;
    const pickupOnly = selected.some((item) => item.pickupOnly);
    const fulfillment = pickupOnly ? "pickup" : shipping;

    useEffect(() => {
        let active = true;
        void getAccountUser().then((user) => { if (active && user) setWishlist(readAccountList(user.uid, "wishlist")); }).catch(() => {});
        return () => { active = false; };
    }, []);

    const update = async (action: () => Promise<unknown>) => {
        setPending(true);
        setError("");
        try { await action(); } catch { setError("장바구니를 변경하지 못했어요. 다시 시도해 주세요."); }
        finally { setPending(false); }
    };

    const confirmRemoval = (moveToWishlist: boolean) => {
        if (pending) return;
        void update(async () => {
            if (moveToWishlist) {
                const user = await getAccountUser();
                if (!user) { setNeedsLogin(true); return; }
                const moved = cart.filter((item) => removeIds.includes(item.id)).map((item): AccountEntry => ({
                    id: item.id, title: item.name, image: item.image, productId: item.productId,
                    details: item.options?.join(" · "), date: new Date().toISOString(),
                    cartItem: item,
                }));
                const existing = readAccountList(user.uid, "wishlist");
                const next = [...moved, ...existing.filter((entry) => !moved.some((item) => item.id === entry.id))];
                writeAccountList(user.uid, "wishlist", next);
                setWishlist(next);
            }
            await removeCartItems(removeIds);
            deleteDialog.current?.close();
        });
    };

    const askToRemove = (ids: string[]) => {
        setNeedsLogin(false);
        setError("");
        setRemoveIds(ids);
        deleteDialog.current?.showModal();
    };

    return (
        <OrderPage step={0}>
            {cartLoading ? <p role="status" className="order-empty">장바구니를 불러오는 중…</p> : cartError ? <p role="alert" className="order-empty">장바구니를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p> : cart.length ? <div className="order-flow__columns">
                <section className="order-cart" aria-label="장바구니 상품">
                    <div className="order-cart__fulfillment" role="group" aria-label="수령 방법">
                        <button className="order-button" type="button" aria-pressed={fulfillment === "delivery"} disabled={pickupOnly} onClick={() => setShipping("delivery")}><Truck size={20} /> 집 배송</button>
                        <button className="order-button" type="button" aria-pressed={fulfillment === "pickup"} onClick={() => setShipping("pickup")}><Store size={20} /> 매장 수령</button>
                    </div>
                    {fulfillment === "pickup" && <PickupStoreDialog value={store} onChange={setStore} />}
                    <div className="order-cart__selection">
                        <label><input type="checkbox" checked={allSelected} disabled={pending}
                            ref={(node) => { if (node) node.indeterminate = selected.length > 0 && !allSelected; }}
                            onChange={(event) => setExcluded(event.target.checked ? [] : cart.map(({ id }) => id))} />전체 선택 ({selected.length})</label>
                        <button className="order-button" type="button" disabled={!selected.length || pending} onClick={() => askToRemove(selectedIds)}>선택 삭제</button>
                    </div>
                    <OrderItems items={cart}
                        selection={(item) => <input type="checkbox" aria-label={`${item.name} 선택`} disabled={pending} checked={!excluded.includes(item.id)}
                            onChange={(event) => setExcluded((ids) => event.target.checked ? ids.filter((id) => id !== item.id) : [...ids, item.id])} />}
                        actions={(item) => {
                            const custom = customCartBuild(item.id);
                            return <><div className="order-item__quantity">
                            <button type="button" aria-label={`${item.name} 수량 줄이기`} disabled={pending || item.quantity <= 1}
                                onClick={() => { void update(() => changeCartQuantity(item.id, -1)); }}>−</button>
                            <span aria-live="polite">{item.quantity}</span>
                            <button type="button" aria-label={`${item.name} 수량 늘리기`} disabled={pending || item.quantity >= maxQuantity}
                                onClick={() => { void update(() => changeCartQuantity(item.id, 1)); }}>+</button>
                        </div>{custom && <Link className="order-button" to={`/customize/${custom.bikeId}`} state={{ editId: item.id }}>옵션 변경</Link>}</>;
                        }}
                        remove={(item) => <button className="order-icon-button" type="button" disabled={pending} aria-label={`${item.name} 삭제`} onClick={() => askToRemove([item.id])}><X size={18} /></button>} />
                    {error && !deleteDialog.current?.open && <p className="order-error" role="alert">{error}</p>}
                </section>
                <aside aria-label="장바구니 결제 요약">
                    <OrderTotals title="주문 금액" totalLabel="결제 예정 금액" totals={calculateTotals(selected, coupon)}
                        before={<OrderCoupon applied={coupon} onChange={setCoupon} />}>
                        <button className="order-button order-button--primary" type="button" disabled={!selected.length || pending}
                            onClick={() => navigate("/checkout", { state: { selectedIds, shipping: fulfillment, store, coupon } })}>주문/결제하기</button>
                        <Link className="order-button" to="/guest-orders">비회원 주문 조회</Link>
                    </OrderTotals>
                </aside>
            </div> : <div className="order-empty order-empty--panel"><ShoppingBag size={30} aria-hidden="true" /><strong>장바구니에 담긴 상품이 없어요.</strong><Link className="order-button order-button--primary" to="/products">쇼핑 계속하기</Link><Link className="order-button" to="/guest-orders">비회원 주문 조회</Link></div>}
            {wishlist.length > 0 && <section className="order-merch"><h2>위시리스트 <small>상품 {wishlist.length}개</small></h2><div>{wishlist.slice(0, 4).map((entry) => (
                <Link key={entry.id} to={entry.href ?? (entry.productId ? `/products/${entry.productId}` : "/mypage?section=wishlist")}>
                    {entry.image && <ProductThumbnail src={entry.image} />}<strong>{entry.title}</strong><small>{entry.details}</small>
                </Link>
            ))}</div></section>}
            {recommendations.length > 0 && <section className="order-merch"><h2>라이딩에 함께 챙겨보세요</h2><div>{recommendations.map((item) => (
                <Link key={item.id} to={`/products/${item.id}`}>{item.image && <ProductThumbnail src={item.image} />}<strong>{item.name}</strong><small>{item.price !== null && won.format(item.price)}</small></Link>
            ))}</div></section>}
            <dialog className="order-dialog order-dialog--notice order-dialog--cart-delete" ref={deleteDialog}
                aria-labelledby="order-delete-title" aria-describedby="order-delete-description"
                onCancel={(event) => { if (pending) event.preventDefault(); }}>
                <OrderDialogClose disabled={pending} onClose={() => deleteDialog.current?.close()} />
                <h2 id="order-delete-title">상품을 삭제할까요?</h2>
                <p id="order-delete-description">{removeIds.length > 1 ? "선택한 상품들을" : "이 상품을"} 장바구니에서 삭제하거나 위시리스트로 옮길 수 있어요.</p>
                {needsLogin && <p className="order-delete-feedback" role="status">위시리스트를 이용하려면 <Link to="/login" state={{ returnTo: "/cart" }}>로그인</Link>해 주세요.</p>}
                {error && <p className="order-error order-delete-feedback" role="alert">{error}</p>}
                <div className="order-dialog__actions">
                    <button className="order-button" type="button" disabled={pending} onClick={() => confirmRemoval(true)}>위시리스트로 옮기기</button>
                    <button className="order-button order-button--primary" type="button" disabled={pending} onClick={() => confirmRemoval(false)}>장바구니에서 삭제</button>
                </div>
            </dialog>
        </OrderPage>
    );
}
