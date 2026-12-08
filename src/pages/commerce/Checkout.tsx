import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, LoaderCircle, Store, Truck } from "lucide-react";
import { PhoneInput } from "../../components/forms/PhoneInput";
import { OrderPage, OrderTotals } from "../../components/commerce/OrderFlow";
import { OrderCoupon } from "../../components/commerce/OrderCoupon";
import { PickupStoreDialog } from "../../components/commerce/PickupStoreDialog";
import { CheckoutPayment } from "../../components/commerce/CheckoutPayment";
import {
    calculateTotals, CartChangedError, confirmDemoOrder, createOrderId, demoPoints, useShop,
    type OrderRequest, type PaymentMethod, type ShippingMethod,
} from "../../data/commerce";
import { getAccountUser, readAccountList } from "../../data/accountActivity";
import { won } from "../../data/products";

const sampleAddress = { postcode: "04524", address: "서울특별시 중구 테스트로 1" };
const emptyPerson = { name: "", family: "", phone: "" };
const samplePerson = { name: "라이더", family: "테스트", phone: "01000000000" };

export function Checkout() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { cart, loading: cartLoading, error: cartError, member } = useShop();
    const selectedIds: unknown = state?.selectedIds;
    const buyNowId: unknown = state?.buyNowId;
    const singleItem = typeof buyNowId === "string";
    const items = singleItem
        ? cart.filter(({ id }) => id === buyNowId).map((item) => ({ ...item, quantity: 1 }))
        : Array.isArray(selectedIds) ? cart.filter(({ id }) => selectedIds.includes(id)) : cart;
    const pickupOnly = items.some((item) => item.pickupOnly);
    const [shipping, setShipping] = useState<ShippingMethod>(state?.shipping === "pickup" ? "pickup" : "delivery");
    const fulfillment = pickupOnly ? "pickup" : shipping;
    const [payment, setPayment] = useState<PaymentMethod>("신용카드");
    const [contact, setContact] = useState({ ...emptyPerson, email: "" });
    const [recipient, setRecipient] = useState(emptyPerson);
    const [address, setAddress] = useState({ postcode: "", address: "", detail: "" });
    const [billing, setBilling] = useState("");
    const [sameBilling, setSameBilling] = useState(true);
    const [selfPickup, setSelfPickup] = useState(true);
    const [store, setStore] = useState<string>(typeof state?.store === "string" ? state.store : "");
    const [coupon, setCoupon] = useState(state?.coupon === true);
    const [deliveryNote, setDeliveryNote] = useState("");
    const [points, setPoints] = useState(0);
    const [agreed, setAgreed] = useState(false);
    const [bank, setBank] = useState("");
    const [cardId, setCardId] = useState("");
    const [review, setReview] = useState<OrderRequest | null>(null);
    const [invalid, setInvalid] = useState(false);
    const [paymentError, setPaymentError] = useState("");
    const [cartChanged, setCartChanged] = useState(false);
    const [pending, setPending] = useState(false);
    const submitting = useRef(false);
    const paymentDialog = useRef<HTMLDialogElement>(null);
    const addressDialog = useRef<HTMLDialogElement>(null);
    const availablePoints = member ? demoPoints : 0;
    const usedPoints = Math.min(availablePoints, Math.max(0, points));
    const totals = calculateTotals(items, coupon, usedPoints);
    const invalidField = fulfillment === "pickup" && !store ? "pickup" :
        payment === "계좌이체" && !bank || payment === "신용카드" && !cardId ? "payment" : null;
    const missing = fulfillment === "pickup" && !store ? "수령 매장을 선택해 주세요." :
        payment === "계좌이체" && !bank ? "출금 은행을 선택해 주세요." :
        payment === "신용카드" && !cardId ? "시연용 카드를 선택하거나 등록해 주세요." : "";
    useEffect(() => {
        if (!member) return;
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            const fields = readAccountList(user.uid, "profile")[0]?.fields;
            const displayName = (fields?.이름 || user.displayName || "").trim();
            const [family, ...given] = displayName.includes(" ") ? displayName.split(/\s+/) :
                /^[가-힣]{2,}$/.test(displayName) ? [displayName.slice(0, 1), displayName.slice(1)] : ["", displayName];
            setContact((current) => ({
                name: current.name || given.join(" "),
                family: current.family || family,
                email: current.email || user.email || "",
                phone: current.phone || fields?.연락처 || user.phoneNumber || "",
            }));
        }).catch(() => {});
        return () => { active = false; };
    }, [member]);
    const showRecipient = fulfillment === "delivery" || !selfPickup;

    const requestPayment = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!items.length || !agreed || submitting.current) return;
        if (invalidField) {
            setInvalid(true);
            const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-checkout-field="${invalidField}"] button, button[data-checkout-field="${invalidField}"]`);
            target?.focus();
            target?.scrollIntoView({ block: "center" });
            return;
        }
        setInvalid(false);
        setPaymentError("");
        setCartChanged(false);
        setReview({
            id: createOrderId(), items, shipping: fulfillment, pickupStore: fulfillment === "pickup" ? store : undefined,
            payment, coupon, points: usedPoints, singleItem, deliveryNote: fulfillment === "delivery" ? deliveryNote : undefined,
        });
        paymentDialog.current?.showModal();
    };

    const pay = async () => {
        if (!review || submitting.current || cartChanged) return;
        submitting.current = true;
        setPending(true);
        setPaymentError("");
        try {
            const order = await confirmDemoOrder(review);
            paymentDialog.current?.close();
            navigate(`/order-complete?order=${order.id}`, { replace: true });
        } catch (error) {
            setCartChanged(error instanceof CartChangedError);
            setPaymentError(error instanceof CartChangedError ? error.message : "가상 주문을 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            submitting.current = false;
            setPending(false);
        }
    };

    const fillExample = () => {
        setContact({ ...samplePerson, email: "rider@example.com" });
        setRecipient(samplePerson);
        setAddress({ ...sampleAddress, detail: "101호" });
        setBilling(sampleAddress.address);
        setStore((current) => current || "서울 데모 매장");
    };

    return <OrderPage step={1}>
        {cartLoading ? <p className="order-empty" role="status">장바구니를 불러오는 중…</p> : cartError ? <p className="order-empty" role="alert">장바구니를 불러오지 못했어요.</p> : !items.length ? <div className="order-empty order-empty--panel"><strong>주문할 상품이 없어요.</strong><Link className="order-button" to="/cart">장바구니로</Link></div> :
            <form className="order-checkout" data-invalid={invalid} onSubmit={requestPayment} onInvalid={(event) => {
                setInvalid(true);
                const first = event.currentTarget.querySelector<HTMLElement>("input:invalid, select:invalid, textarea:invalid");
                if (first === event.target) first?.scrollIntoView({ block: "center" });
            }}>
                {invalid && <p className="order-validation" role="alert"><AlertCircle size={18} />{missing || "필수 주문 정보를 확인해 주세요."}</p>}
                <div className="order-flow__columns">
                    <div className="order-checkout__fields">
                        <section className="order-block">
                            <header className="order-block__heading"><div><h2>주문자 정보</h2><p>{member ? "회원 주문 · 결제 후 마이페이지에서 확인할 수 있어요." : "비회원 주문 · 이 브라우저에서 주문번호로 조회할 수 있어요."}</p></div></header>
                            <div className="order-form-row">
                                <label className="order-field">이름 *<input required autoComplete="given-name" placeholder="이름 입력" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /></label>
                                <label className="order-field">성 *<input required autoComplete="family-name" placeholder="성 입력" value={contact.family} onChange={(e) => setContact({ ...contact, family: e.target.value })} /></label>
                                <label className="order-field">이메일 *<input required autoComplete="email" type="email" placeholder="example@example.com" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></label>
                                <label className="order-field">전화번호 *<PhoneInput required autoComplete="tel" pattern="[0-9]{2,3}-[0-9]{3,4}-[0-9]{4}" placeholder="010-0000-0000" value={contact.phone} onValueChange={(phone) => setContact({ ...contact, phone })} /></label>
                            </div>
                        </section>

                        <h2 className="order-checkout__section-title">주문 수령 방법 확인</h2>
                        <section className="order-block">
                            <div className="order-cart__fulfillment" role="group" aria-label="수령 방법">
                                <button className="order-button" type="button" aria-pressed={fulfillment === "delivery"} disabled={pickupOnly} onClick={() => setShipping("delivery")}><Truck size={18} /> 집 배송</button>
                                <button className="order-button" type="button" aria-pressed={fulfillment === "pickup"} onClick={() => setShipping("pickup")}><Store size={18} /> 매장 수령</button>
                            </div>
                            {pickupOnly && <p className="order-hint">매장 수령 전용 상품이 포함되어 있어요.</p>}
                            <div className="order-fulfillment-heading">
                                {fulfillment === "pickup" ? <Store size={21} /> : <Truck size={21} />}
                                <div><h3>{fulfillment === "pickup" ? "매장 수령" : "집 배송"}</h3><p>{items.map((item) => `${item.name} · 수량 ${item.quantity}`).join(" / ")}</p></div>
                            </div>
                            {fulfillment === "pickup" ? <>
                                <div data-checkout-field="pickup"><PickupStoreDialog value={store} onChange={setStore} /></div>
                                <label className="order-checkbox"><input type="checkbox" checked={selfPickup} onChange={(e) => setSelfPickup(e.target.checked)} />주문자가 직접 수령해요.</label>
                            </> : <>
                                <h3>배송지 주소</h3>
                                <div className="order-form-action order-postcode">
                                    <label className="order-field">우편번호 *<input required inputMode="numeric" autoComplete="postal-code" maxLength={5} pattern="[0-9]{5}" placeholder="우편번호" value={address.postcode} onChange={(e) => setAddress({ ...address, postcode: e.target.value })} /></label>
                                    <button className="order-button" type="button" onClick={() => addressDialog.current?.showModal()}>주소 검색</button>
                                </div>
                            </>}
                            {showRecipient && <div className="order-form-row order-form-row--three">
                                <label className="order-field">수령인 이름 *<input required placeholder="수령인 이름" value={recipient.name} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} /></label>
                                <label className="order-field">성 *<input required placeholder="수령인 성" value={recipient.family} onChange={(e) => setRecipient({ ...recipient, family: e.target.value })} /></label>
                                <label className="order-field">전화번호 *<PhoneInput required pattern="[0-9]{2,3}-[0-9]{3,4}-[0-9]{4}" placeholder="010-0000-0000" value={recipient.phone} onValueChange={(phone) => setRecipient({ ...recipient, phone })} /></label>
                            </div>}
                            {fulfillment === "delivery" ? <>
                                <div className="order-form-row">
                                    <label className="order-field">도로명 주소 *<input required autoComplete="address-line1" placeholder="기본 주소를 입력해 주세요" value={address.address} onChange={(e) => setAddress({ ...address, address: e.target.value })} /></label>
                                    <label className="order-field">상세 주소<input autoComplete="address-line2" placeholder="동·호수 또는 층" value={address.detail} onChange={(e) => setAddress({ ...address, detail: e.target.value })} /></label>
                                </div>
                                <label className="order-field">배송 요청사항<select value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)}><option value="">배송 요청사항을 선택해 주세요</option><option>문 앞에 놓아 주세요</option><option>배송 전에 연락해 주세요</option><option>경비실에 맡겨 주세요</option></select></label>
                            </> : <p className="order-note"><strong>매장 수령 안내</strong>수령 안내를 확인한 뒤 선택한 매장에 방문해 주세요.</p>}
                        </section>

                        <h2 className="order-checkout__section-title">결제 정보</h2>
                        <section className="order-block"><header className="order-block__heading"><div><h2>쿠폰 · 할인</h2><p>장바구니에서 적용한 쿠폰을 여기에서 확인하고 바꿀 수 있어요.</p></div></header><OrderCoupon applied={coupon} onChange={setCoupon} member={member} />
                            <details className="order-points"><summary>보유 포인트 {availablePoints.toLocaleString("ko-KR")}P · {availablePoints ? "사용 가능" : "사용할 수 있는 포인트 없음"}</summary><div className="order-form-action">
                                <label className="order-field">포인트<input type="number" min={0} max={availablePoints} disabled={!availablePoints} step={1} value={usedPoints} onChange={(e) => setPoints(Number(e.target.value))} /></label>
                                <button className="order-button" type="button" disabled={!availablePoints} onClick={() => setPoints(availablePoints)}>전액 사용</button>
                            </div></details>
                        </section>
                        <CheckoutPayment method={payment} onMethodChange={setPayment} bank={bank} onBankChange={setBank} cardId={cardId} onCardChange={setCardId} />
                        <section className="order-block">
                            <h2>청구 주소</h2>
                            <label className="order-checkbox"><input type="checkbox" checked={sameBilling} onChange={(e) => setSameBilling(e.target.checked)} />청구 주소가 배송지와 같아요</label>
                            {sameBilling ? <p className="order-note">{fulfillment === "pickup" ? "매장 수령 주문입니다." : "배송지에 입력한 수령인, 연락처와 주소를 사용해요."}</p> :
                                <label className="order-field">청구 주소 *<input required value={billing} onChange={(e) => setBilling(e.target.value)} /></label>}
                        </section>
                        <section className="order-block order-agreements">
                            <label className="order-checkbox"><input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />이용 약관 및 개인정보 보호정책에 동의합니다 (필수)</label>
                            {!agreed && <p className="order-validation"><AlertCircle size={16} />주문하려면 필수 약관에 동의해 주세요.</p>}
                        </section>
                    </div>
                    <aside aria-label="주문 요약"><OrderTotals title="주문 요약" totalLabel="주문 합계" totals={totals} items={items} /></aside>
                </div>
                <div className="order-checkout__pay">
                    <div><strong>주문 합계 {won.format(totals.total)}</strong><small>실제로 청구되지 않는 가상 결제예요.</small></div>
                    <button className="order-text-button" type="button" onClick={fillExample}>테스트 정보 채우기</button>
                    <button className="order-button order-button--primary" type="submit" disabled={!agreed || pending}>결제하기</button>
                </div>
            </form>}
        <dialog className="order-dialog" ref={addressDialog} aria-labelledby="delivery-search-title">
            <h2 id="delivery-search-title">테스트 주소 검색</h2>
            <button type="button" className="order-button order-address-option" onClick={() => { setAddress({ ...address, ...sampleAddress }); addressDialog.current?.close(); }}>{sampleAddress.postcode} · {sampleAddress.address}</button>
            <form method="dialog" className="order-dialog__actions"><button className="order-button">닫기</button></form>
        </dialog>
        <dialog className={review?.payment === "계좌이체" && !paymentError && !pending ? "order-dialog order-dialog--payment" : "order-dialog order-dialog--notice"} ref={paymentDialog} aria-labelledby="demo-payment-title" onCancel={(event) => { if (submitting.current) event.preventDefault(); }}>
            {pending ? <div className="order-processing" role="status"><LoaderCircle size={40} /><h2 id="demo-payment-title">결제를 진행하고 있어요.</h2><p>잠시만 기다려 주세요.</p></div> : <>
                <h2 id="demo-payment-title">{paymentError ? "결제를 완료하지 못했어요." : review?.payment === "계좌이체" ? "이체 금액 확인" : "가상 결제 확인"}</h2>
                {review && <p className="order-dialog__total">{review.payment === "계좌이체" ? bank : review.payment}<strong>{won.format(calculateTotals(review.items, review.coupon, review.points).total)}</strong></p>}
                {paymentError ? <p className="order-error" role="alert">{paymentError}</p> : <p>승인하면 테스트 주문이 생성됩니다.</p>}
                <div className="order-dialog__actions">
                    <button className="order-button" type="button" onClick={() => paymentDialog.current?.close()}>{paymentError ? "주문서로 돌아가기" : "취소"}</button>
                    {!cartChanged && <button className="order-button order-button--primary" type="button" onClick={() => { void pay(); }}>{paymentError ? "다시 시도" : "가상 결제 승인"}</button>}
                </div>
            </>}
        </dialog>
    </OrderPage>;
}
