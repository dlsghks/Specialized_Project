import { AddressSearchDialog, PaymentConfirmation } from "./sections/CheckoutDialogs";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Store, Truck } from "lucide-react";
import { CheckoutField } from "./sections/CheckoutField";
import { CheckoutContact, RecipientFields } from "./sections/CheckoutContact";
import { DeliveryNote, SavedDeliveryAddresses } from "./sections/DeliveryOptions";
import { OrderPage, OrderTotals } from "../../components/commerce/OrderFlow";
import { CheckoutDiscounts } from "./sections/CheckoutDiscounts";
import { CheckoutSectionHeading } from "./sections/CheckoutSectionHeading";
import { PickupStoreDialog, type PickupStore } from "../../components/commerce/PickupStoreDialog";
import { CheckoutPayment } from "../../components/commerce/CheckoutPayment";
import {
    calculateTotals, preferredOrderShipping, itemShipping, pickupLocation, CartChangedError, confirmDemoOrder, createOrderId, shippingMethods, useShop,
    type OrderRequest, type PaymentMethod, type CartItem,
} from "../../data/commerce";
import { getAccountUser, readAccountList, writeAccountList, type AccountEntry } from "../../data/accountActivity";
import { rememberGuestOrder } from "../../data/commerce/guestLookup";
import { couponUnavailable, type CouponChoice } from "../../data/commerce/coupons";
import { won } from "../../data/products";
import "../../styles/pages/Checkout.scss";

const blankAddress = { postcode: "", address: "", detail: "" };
const sampleAddress = { postcode: "04524", address: "서울특별시 중구 테스트로 1" };
const emptyPerson = { name: "", family: "", phone: "" };
const samplePerson = { name: "라이더", family: "테스트", phone: "01000000000" };

function inputErrorMessage(field: HTMLInputElement) {
    if (field.validity.typeMismatch && field.type === "email") return "이메일 주소를 올바른 형식으로 입력해 주세요.";
    if (field.type === "tel" && field.validity.patternMismatch) return "전화번호를 올바른 형식으로 입력해 주세요.";
    if (field.name === "postcode" && field.validity.patternMismatch) return "우편번호는 숫자 5자리로 입력해 주세요.";
    return "이 항목을 입력해 주세요.";
}

function FulfillmentHeading({ pickup = false, items }: { pickup?: boolean; items: CartItem[] }) {
    const first = items[0]?.name.split(" – ")[0] ?? "";
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    return <div className="order-fulfillment-heading">
        <span className="order-fulfillment-heading__icon" aria-hidden="true">{pickup ? <Store size={22} /> : <Truck size={24} />}</span>
        <div><h3>{pickup ? "매장 수령" : "집 배송"}{!pickup && <small>CJ 로지스</small>}</h3>
            <p title={items.map(item => item.name).join(", ")}>{first}{items.length > 1 && ` 외 ${items.length - 1}건`} · 총 수량 {quantity}</p>
        </div>
    </div>;
}

// 하단 주문하기 버튼은 *가 붙은 필수 항목이 모두 채워져야 활성화된다
const phonePattern = /^[0-9]{2,3}-?[0-9]{3,4}-?[0-9]{4}$/;
const filled = (value: string) => value.trim().length > 0;
function personComplete(person: { name: string; family: string; phone: string }, requireFamily: boolean) {
    return filled(person.name) && (!requireFamily || filled(person.family)) && phonePattern.test(person.phone);
}

export function Checkout() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { cart, loading: cartLoading, error: cartError, member } = useShop();
    const selectedIds: unknown = state?.selectedIds;
    const buyNowId: unknown = state?.buyNowId;
    const buyNowIds: unknown = state?.buyNowIds;
    const immediateIds = typeof buyNowId === "string" ? [buyNowId] :
        Array.isArray(buyNowIds) ? buyNowIds.filter((id): id is string => typeof id === "string") : null;
    const singleItem = immediateIds !== null;
    const items = immediateIds
        ? cart.filter(({ id }) => immediateIds.includes(id)).map((item) => ({ ...item, quantity: 1 }))
        : Array.isArray(selectedIds) ? cart.filter(({ id }) => selectedIds.includes(id)) : cart;
    const deliveryItems = items.filter(item => itemShipping(item) === "delivery");
    const pickupItems = items.filter(item => itemShipping(item) === "pickup");
    const hasDelivery = deliveryItems.length > 0;
    const hasPickup = pickupItems.length > 0;
    const fulfillment = preferredOrderShipping(items);
    const [pickupRecipient, setPickupRecipient] = useState(emptyPerson);
    const [payment, setPayment] = useState<PaymentMethod>("신용카드");
    const [contact, setContact] = useState({ ...emptyPerson, email: "" });
    const [recipient, setRecipient] = useState(emptyPerson);
    const [address, setAddress] = useState(blankAddress);
    const [billing, setBilling] = useState("");
    const [sameBilling, setSameBilling] = useState(true);
    const [selfPickup, setSelfPickup] = useState(true);
    const [chosenStore, setStore] = useState<PickupStore | null>(() => {
        const value = state?.store;
        if (typeof value === "string") return value ? { name: value } : null;
        return typeof value?.name === "string" && value.name ? { name: value.name, address: typeof value.address === "string" ? value.address : undefined } : null;
    });
    const store = chosenStore ?? pickupLocation(pickupItems);
    const [coupon, setCoupon] = useState<CouponChoice>(state?.coupon === true ? "DEMO" : "");
    const [deliveryNote, setDeliveryNote] = useState("");
    const [customDeliveryNote, setCustomDeliveryNote] = useState("");
    const [addresses, setAddresses] = useState<AccountEntry[]>([]);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [saveAddress, setSaveAddress] = useState(false);
    const [prefilled, setPrefilled] = useState(false);
    const deliveryChanged = useRef(false);
    const savedRecipientName = useRef(false);
    const [agreed, setAgreed] = useState(false);
    const [bank, setBank] = useState("");
    const [cardId, setCardId] = useState("");
    const [review, setReview] = useState<OrderRequest | null>(null);
    const [validationError, setValidationError] = useState<{ field: string; message: string } | null>(null);
    const form = useRef<HTMLFormElement>(null);
    const [paymentError, setPaymentError] = useState("");
    const [cartChanged, setCartChanged] = useState(false);
    const [pending, setPending] = useState(false);
    const submitting = useRef(false);
    const paymentDialog = useRef<HTMLDialogElement>(null);
    const [addressSearch, setAddressSearch] = useState(false);
    const detailInput = useRef<HTMLInputElement>(null);
    const addressPicked = useRef(false);
    const subtotal = calculateTotals(items).subtotal;
    // 발급받은 쿠폰 중 고른 것만 적용하고, 조건이 맞지 않게 된 쿠폰은 적용하지 않는다
    const appliedCoupon: CouponChoice = coupon && !couponUnavailable(coupon, { subtotal, pickup: hasPickup }) ? coupon : "";
    const totals = calculateTotals(items, appliedCoupon);
    const pickupError = hasPickup && !store ? "수령 매장을 선택해 주세요." : "";
    const paymentMethodError = payment === "계좌이체" && !bank ? "출금 은행을 선택해 주세요." :
        payment === "신용카드" && !cardId ? "시연용 카드를 선택하거나 등록해 주세요." : "";
    const requiredComplete = personComplete(contact, true) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim()) &&
        (!hasPickup || selfPickup || personComplete(pickupRecipient, true)) &&
        (!hasDelivery || (/^[0-9]{5}$/.test(address.postcode) && filled(address.address) &&
            personComplete(recipient, !selectedAddress && !savedRecipientName.current))) &&
        (sameBilling || filled(billing)) && !pickupError && !paymentMethodError && agreed;

    useLayoutEffect(() => {
        if (!validationError) return;
        const field = validationError.field;
        const target = form.current?.querySelector<HTMLElement>(
            `input[name="${field}"], button[data-checkout-field="${field}"], [data-checkout-field="${field}"] button`,
        );
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center" });
    }, [validationError]);
    useEffect(() => {
        if (!member) return;
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            const fields = readAccountList(user.uid, "profile")[0]?.fields;
            const displayName = (fields?.이름 || user.displayName || "").trim();
            const [family, ...given] = fields && Object.hasOwn(fields, "성") ? [fields.성, displayName] :
                displayName.includes(" ") ? displayName.split(/\s+/) :
                /^[가-힣]{2,}$/.test(displayName) ? [displayName.slice(0, 1), displayName.slice(1)] : ["", displayName];
            setContact((current) => ({
                name: current.name || given.join(" "),
                family: current.family || family,
                email: current.email || user.email || "",
                phone: current.phone || fields?.연락처 || user.phoneNumber || "",
            }));
            setPrefilled(Boolean(displayName || user.email || fields?.연락처 || user.phoneNumber));
            const saved = readAccountList(user.uid, "addresses");
            setAddresses(saved);
            if (!deliveryChanged.current && saved[0]) selectAddress(saved[0]);
        }).catch(() => {});
        return () => { active = false; };
    }, [member]);


    function selectAddress(entry?: AccountEntry) {
        const fields = entry?.fields;
        savedRecipientName.current = Boolean(fields?.["받는 분"] && !fields.성);
        setSelectedAddress(entry?.id ?? "");
        setSaveAddress(false);
        setAddress(fields ? { postcode: fields.우편번호 ?? "", address: fields.주소 ?? "", detail: fields["상세 주소"] ?? "" } : blankAddress);
        setRecipient(fields ? { name: fields["받는 분"] ?? "", family: fields.성 ?? "", phone: fields.연락처 ?? "" } : emptyPerson);
    }

    function changeAddress(next: typeof address) {
        deliveryChanged.current = true;
        setSelectedAddress("");
        setAddress(next);
    }

    const requestPayment = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!items.length || !agreed || submitting.current) return;
        const field = event.currentTarget.querySelector<HTMLInputElement>("input:invalid");
        if (field) {
            setValidationError({ field: field.name, message: inputErrorMessage(field) });
            return;
        }
        if (pickupError || paymentMethodError) {
            setValidationError({ field: pickupError ? "pickup" : "payment", message: pickupError || paymentMethodError });
            return;
        }
        setValidationError(null);
        setPaymentError("");
        setCartChanged(false);
        setReview({
            id: createOrderId(), items, shipping: fulfillment, pickupStore: hasPickup ? store?.name : undefined,
            pickupAddress: hasPickup ? store?.address : undefined,
            pickupFitting: hasPickup && appliedCoupon === "PICKUP_FIT",
            payment, coupon: appliedCoupon, points: 0, singleItem, deliveryNote: hasDelivery ? (deliveryNote === "custom" ? customDeliveryNote.trim() : deliveryNote) : undefined,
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
            let lookupUnavailable = false;
            if (!order.ownerId) {
                try { await rememberGuestOrder(contact.phone, order); }
                catch { lookupUnavailable = true; }
            }
            if (hasDelivery && saveAddress && !selectedAddress && order.ownerId) {
                try {
                    const currentUser = await getAccountUser();
                    if (currentUser?.uid === order.ownerId) {
                        const fields = { 별칭: "배송지", "받는 분": recipient.name.trim(), 성: recipient.family.trim(),
                            연락처: recipient.phone, 우편번호: address.postcode, 주소: address.address.trim(), "상세 주소": address.detail.trim() };
                        const existing = readAccountList(order.ownerId, "addresses");
                        if (!existing.some((entry) => entry.fields?.주소 === fields.주소 && entry.fields?.["상세 주소"] === fields["상세 주소"] &&
                            entry.fields?.["받는 분"] === fields["받는 분"] && entry.fields?.연락처 === fields.연락처)) {
                            writeAccountList(order.ownerId, "addresses", [...existing, { id: crypto.randomUUID(), title: fields.별칭, fields }]);
                        }
                    }
                } catch { /* The saved order remains valid if browser storage is unavailable. */ }
            }
            paymentDialog.current?.close();
            navigate(`/order-complete?order=${order.id}${order.ownerId ? "" : "&guest=1"}`, { replace: true, state: { lookupUnavailable } });
        } catch (error) {
            setCartChanged(error instanceof CartChangedError);
            setPaymentError(error instanceof CartChangedError ? error.message : "가상 주문을 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            submitting.current = false;
            setPending(false);
        }
    };

    const fillExample = () => {
        setValidationError(null);
        setContact({ ...samplePerson, email: "rider@example.com" });
        setRecipient(samplePerson);
        setPickupRecipient(samplePerson);
        savedRecipientName.current = false;
        changeAddress({ ...sampleAddress, detail: "101호" });
        setBilling(sampleAddress.address);
        if (hasPickup && !store) setStore({ name: "서울 데모 매장" });
    };

    return <OrderPage step={1}>
        {cartLoading ? <p className="order-empty" role="status">장바구니를 불러오는 중…</p> : cartError ? <p className="order-empty" role="alert">장바구니를 불러오지 못했어요.</p> : !items.length ? <div className="order-empty order-empty--panel"><strong>주문할 상품이 없어요.</strong><Link className="order-button" to="/cart">장바구니로</Link></div> :
            <form className="order-checkout" ref={form} noValidate onSubmit={requestPayment} onChange={(event) => {
                const input = event.target;
                if (input instanceof HTMLInputElement && input.name === validationError?.field && input.validity.valid) {
                    setValidationError(null);
                }
            }}>
                <div className="order-flow__columns">
                    <div className="order-checkout__fields">
                        <CheckoutContact contact={contact} error={validationError} member={member} prefilled={Boolean(member && prefilled)} onChange={setContact} />

                        <h2 className="order-checkout__section-title">주문 수령 방법 확인</h2>
                        {hasPickup && <section className="order-block">
                            <FulfillmentHeading pickup items={pickupItems} />
                            <div data-checkout-field="pickup">
                                <PickupStoreDialog value={store} onChange={setStore} />
                                {validationError?.field === "pickup" && pickupError && <p className="order-field-error" role="alert">{pickupError}</p>}
                            </div>
                            <label className="order-checkbox"><input type="checkbox" checked={selfPickup} onChange={(e) => setSelfPickup(e.target.checked)} />주문자가 직접 수령해요.</label>
                            {!selfPickup && <RecipientFields prefix="pickup" recipient={pickupRecipient} onChange={setPickupRecipient} error={validationError} requireFamily />}
                            <p className="order-note"><strong>매장 수령 안내</strong>수령 준비가 완료되면 이메일로 알려드려요. 안내를 받은 뒤 7일 이내에 수령해 주세요. 기간 내 방문이 어렵다면 주문 확인 이메일에 적힌 매장으로 연락해 주세요. 방문 시 주문 확인 이메일과 정부 발급 신분증이 필요해요. 최초 안내 후 15일이 지나도록 미수령하거나 매장에 연락하지 않으면 주문이 취소되고, 보관·재입고 비용 50,000원이 부과될 수 있어요.</p>
                        </section>}
                        {hasDelivery && <section className="order-block">
                            <FulfillmentHeading items={deliveryItems} />
                            <CheckoutSectionHeading title="배송지 주소" level={3} editable />
                            {member && <SavedDeliveryAddresses entries={addresses} selected={selectedAddress} onSelect={(entry) => {
                                deliveryChanged.current = true;
                                selectAddress(entry);
                            }} />}
                            <div className="order-form-action order-postcode">
                                <CheckoutField name="postcode" label="우편번호 *" error={validationError}><input required inputMode="numeric" autoComplete="postal-code" maxLength={5} pattern="[0-9]{5}" placeholder="우편번호" value={address.postcode} onChange={(e) => changeAddress({ ...address, postcode: e.target.value })} /></CheckoutField>
                                <button className="order-button" type="button" onClick={() => setAddressSearch(true)}>주소 검색</button>
                            </div>
                            <RecipientFields error={validationError} requireFamily={!selectedAddress && !savedRecipientName.current} recipient={recipient} onChange={(next) => {
                                deliveryChanged.current = true;
                                setRecipient(next);
                                if (selectedAddress) setSelectedAddress("");
                            }} />
                            <div className="order-form-row">
                                <CheckoutField name="street" label="도로명 주소 *" error={validationError}><input required autoComplete="address-line1" placeholder="기본 주소를 입력해 주세요" value={address.address} onChange={(e) => changeAddress({ ...address, address: e.target.value })} /></CheckoutField>
                                <label className="order-field">상세 주소<input ref={detailInput} autoComplete="address-line2" placeholder="동·호수 또는 층" value={address.detail} onChange={(e) => changeAddress({ ...address, detail: e.target.value })} /></label>
                            </div>
                            <DeliveryNote value={deliveryNote} custom={customDeliveryNote} onChange={setDeliveryNote} onCustomChange={setCustomDeliveryNote} />
                            {member && !selectedAddress && <label className="order-checkbox"><input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} />다음 주문을 위해 배송지 정보를 저장할래요.</label>}
                        </section>}

                        <h2 className="order-checkout__section-title">결제 정보</h2>
                        <CheckoutDiscounts coupon={appliedCoupon} pickup={hasPickup} subtotal={subtotal} onCouponChange={setCoupon} />
                        <CheckoutPayment method={payment} onMethodChange={setPayment} bank={bank} onBankChange={setBank} cardId={cardId} onCardChange={setCardId} validationMessage={validationError?.field === "payment" ? paymentMethodError : ""} />
                        <section className="order-block">
                            <CheckoutSectionHeading title="청구 주소" />
                            <label className="order-checkbox"><input type="checkbox" checked={sameBilling} onChange={(e) => setSameBilling(e.target.checked)} />청구 주소가 배송지와 같아요</label>
                            {sameBilling ? <p className="order-note">{!hasDelivery ? "매장 수령 주문입니다." : "배송지에 입력한 수령인, 연락처와 주소를 사용해요."}</p> :
                                <CheckoutField name="billing" label="청구 주소 *" error={validationError}><input required value={billing} onChange={(e) => setBilling(e.target.value)} /></CheckoutField>}
                        </section>
                        <section className="order-block order-agreements">
                            <label className="order-checkbox"><input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />이용 약관 및 개인정보 보호정책에 동의합니다 (필수)</label>
                            {!agreed && <p className="order-validation"><AlertCircle size={16} />주문하려면 필수 약관에 동의해 주세요.</p>}
                        </section>
                    </div>
                    <aside aria-label="주문 요약"><OrderTotals shipping={hasDelivery && hasPickup ? "mixed" : fulfillment} title="주문 요약" totalLabel="주문 합계" totals={totals} items={items}
                        describe={(item) => [shippingMethods[itemShipping(item)], `수량 ${item.quantity}`, `개당 ${won.format(item.price)}`].join(" · ")}>
                        <p className="order-summary__note">평일 오후 2시 전 주문은 당일 발송합니다. 주문 취소는 오후 2시 30분까지 채팅으로 문의해 주세요. 기본 배송은 영업일 기준 7일 이내입니다.</p>
                    </OrderTotals></aside>
                </div>
                <div className="order-checkout__pay">
                    <p><strong>주문 합계</strong><span>{won.format(totals.total)}</span></p>
                    <button className="order-text-button" type="button" onClick={fillExample}>테스트 정보 채우기</button>
                    <button className="order-button order-button--primary" type="submit" disabled={!requiredComplete || pending}
                        title={requiredComplete ? undefined : "필수 항목(*)을 모두 입력하면 주문할 수 있어요."}>주문하기</button>
                </div>
            </form>}
        <AddressSearchDialog open={addressSearch} onClose={() => {
            setAddressSearch(false);
            // 주소를 고르고 닫혔다면 팝업이 포커스를 되돌린 뒤 상세 주소 칸으로 옮겨 동·호수를 바로 쓰게 한다
            if (!addressPicked.current) return;
            addressPicked.current = false;
            detailInput.current?.focus();
        }} onSelect={({ zonecode, address: picked }) => {
            changeAddress({ ...address, postcode: zonecode, address: picked });
            if (validationError?.field === "postcode" || validationError?.field === "street") setValidationError(null);
            addressPicked.current = true;
            setAddressSearch(false);
        }} />
        <PaymentConfirmation dialog={paymentDialog} review={review} pending={pending} bank={bank}
            error={paymentError} cartChanged={cartChanged} onPay={() => { void pay(); }} />
    </OrderPage>;
}
