import { AccountPrompt } from "../../components/ui/AccountPrompt";
import { FulfillmentOptions } from "../../components/commerce/FulfillmentOptions";
import { CartMerchandise } from "./sections/CartMerchandise";
import { CartRemoveDialog } from "./sections/CartRemoveDialog";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag, X } from "lucide-react";
import { OrderItems, OrderPage, OrderTotals } from "../../components/commerce/OrderFlow";
import { OrderCoupon } from "../../components/commerce/OrderCoupon";
import { PickupStoreDialog, type PickupStore } from "../../components/commerce/PickupStoreDialog";
import { getAccountUser, readAccountList, writeAccountList, type AccountEntry } from "../../data/accountActivity";
import { addCartItem, calculateTotals, preferredOrderShipping, itemShipping, pickupLocation, changeCartQuantity, maxQuantity, removeCartItems, useShop, type ShippingMethod } from "../../data/commerce";
import { customCartBuild } from "../../data/customize/customCartBuild";

export function Cart() {
    const navigate = useNavigate();
    const { cart, member, loading: cartLoading, error: cartError } = useShop();
    const [excluded, setExcluded] = useState<string[]>([]);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<ShippingMethod | "all">("all");
    const { state } = useLocation();
    const [storeChoice, setStoreChoice] = useState<{ key: string; store: PickupStore } | null>(null);
    const [coupon, setCoupon] = useState(false);
    const [wishlist, setWishlist] = useState<AccountEntry[]>([]);
    const [removeIds, setRemoveIds] = useState<string[]>([]);
    const [needsLogin, setNeedsLogin] = useState(false);
    const [removeOpen, setRemoveOpen] = useState(false);
    const orderDialog = useRef<HTMLDialogElement>(null);
    const deleteDialog = useRef<HTMLDialogElement>(null);
    const visible = cart.filter(item => filter === "all" || itemShipping(item) === filter);
    const selected = visible.filter(({ id }) => !excluded.includes(id));
    const selectedIds = selected.map(({ id }) => id);
    const allSelected = visible.length > 0 && selected.length === visible.length;
    const fulfillment = preferredOrderShipping(selected);
    const pickupKey = JSON.stringify(selected.filter(item => itemShipping(item) === "pickup").map(item => item.id));
    const store = storeChoice?.key === pickupKey ? storeChoice.store : pickupLocation(selected);
    const mixed = fulfillment === "pickup" && selected.some(item => itemShipping(item) === "delivery");

    const checkout = { selectedIds, shipping: fulfillment, store, coupon };
    const proceed = () => navigate("/checkout", { state: checkout });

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
        setRemoveOpen(true);
    };

    return (
        <OrderPage step={0}>
            {typeof state?.cartNotice === "string" && <p role="status">{state.cartNotice}</p>}
            {cartLoading ? <p role="status" className="order-empty">장바구니를 불러오는 중…</p> : cartError ? <p role="alert" className="order-empty">장바구니를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p> : cart.length ? <div className="order-flow__columns">
                <section className="order-cart" aria-label="장바구니 상품">
                    <FulfillmentOptions value={filter} items={cart} onChange={setFilter} />
                    {!visible.length && <p className="order-hint">이 수령 방법에 해당하는 상품이 없어요.</p>}
                    {fulfillment === "pickup" && <PickupStoreDialog value={store} onChange={next => setStoreChoice({ key: pickupKey, store: next })} />}
                    <div className="order-cart__selection">
                        <label><input type="checkbox" checked={allSelected} disabled={pending || !visible.length}
                            ref={(node) => { if (node) node.indeterminate = selected.length > 0 && !allSelected; }}
                            onChange={(event) => {
                                const rest = excluded.filter(id => !visible.some(item => item.id === id));
                                setExcluded(event.target.checked ? rest : [...rest, ...visible.map(item => item.id)]);
                            }} />전체 선택 ({selected.length})</label>
                        <button className="order-button" type="button" disabled={!selected.length || pending} onClick={() => askToRemove(selectedIds)}>선택 삭제</button>
                    </div>
                    <OrderItems items={visible}
                        selection={(item) => <input type="checkbox" aria-label={`${item.name} 선택`} disabled={pending} checked={!excluded.includes(item.id)}
                            onChange={(event) => setExcluded((ids) => event.target.checked ? ids.filter((id) => id !== item.id) : [...ids, item.id])} />}
                        actions={(item) => {
                            const custom = customCartBuild(item.id);
                            return <div className="order-item__actions"><div className="order-item__quantity">
                            <button type="button" aria-label={`${item.name} 수량 줄이기`} disabled={pending || item.quantity <= 1}
                                onClick={() => { void update(() => changeCartQuantity(item.id, -1)); }}>−</button>
                            <span aria-live="polite">{item.quantity}</span>
                            <button type="button" aria-label={`${item.name} 수량 늘리기`} disabled={pending || item.quantity >= maxQuantity}
                                onClick={() => { void update(() => changeCartQuantity(item.id, 1)); }}>+</button>
                        </div>{custom && <Link className="order-button" to={`/customize/${custom.bikeId}`} state={{ editId: item.id }}>옵션 변경</Link>}</div>;
                        }}
                        remove={(item) => <button className="order-icon-button order-item__remove" type="button" disabled={pending} aria-label={`${item.name} 삭제`} onClick={() => askToRemove([item.id])}><X size={18} /></button>} />
                </section>
                <aside aria-label="장바구니 결제 요약">
                    <OrderTotals shipping={mixed ? "mixed" : fulfillment} title="주문 금액" totalLabel="결제 예정 금액" totals={calculateTotals(selected, coupon)}
                        before={<OrderCoupon applied={coupon} onChange={setCoupon} />}>
                        <button className="order-button order-button--primary" type="button" disabled={!selected.length || pending}
                            onClick={() => member ? proceed() : orderDialog.current?.showModal()}>주문/결제하기</button>
                    </OrderTotals>
                </aside>
            </div> : <div className="order-empty order-empty--panel">
                <ShoppingBag size={30} aria-hidden="true" />
                <strong>장바구니에 담긴 상품이 없어요.</strong>
                <div className="order-empty__actions">
                    <Link className="order-button order-button--primary" to="/products">쇼핑 계속하기</Link>
                </div>
            </div>}
            {error && !removeOpen && <p className="order-error" role="alert">{error}</p>}
            <CartMerchandise wishlist={wishlist} pending={pending} onAdd={(item) => {
                if (!pending) void update(() => addCartItem({ ...item, quantity: 1 }));
            }} />
            {!member && <AccountPrompt dialog={orderDialog} eyebrow="CHECKOUT" heading="로그인하고 주문하시겠어요?"
                description="로그인하면 마이페이지에서 주문 내역과 배송 상태를 확인할 수 있어요."
                note="회원가입 없이도 주문할 수 있어요."
                state={{ returnTo: "/checkout", returnState: checkout, resumeGuestOrder: true }}
                onGuest={proceed} />}
            <CartRemoveDialog dialog={deleteDialog} count={removeIds.length} pending={pending} needsLogin={needsLogin} error={error} onConfirm={confirmRemoval} onClose={() => setRemoveOpen(false)} />
        </OrderPage>
    );
}
