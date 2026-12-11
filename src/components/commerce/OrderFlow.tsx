import { Breadcrumbs } from "../ui/Breadcrumbs";
import { useLayoutEffect, type ReactNode } from "react";
import { Bike } from "lucide-react";
import { Link } from "react-router-dom";
import { calculateTotals, itemShipping, shippingMethods, type CartItem, type Order } from "../../data/commerce";
import { ProductThumbnail } from "../products/ProductThumbnail";
import { won } from "../../data/products";
import "../../styles/pages/Cart.scss";

const steps = [
    { label: "01 장바구니", title: "장바구니" },
    { label: "02 주문 / 결제", title: "주문 / 결제" },
    { label: "03 결제 완료", title: "결제 완료" },
] as const;

export function OrderPage({ step, title, children }: { step: 0 | 1 | 2; title?: string; children: ReactNode }) {
    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, [step]);

    const english = step === 0 ? "SHOPPING CART" : "CHECKOUT";
    const status = step === 2 && Boolean(title);
    return (
        <section className="order-flow" data-step={step} aria-label={title ?? steps[step].title}>
            <div className="order-flow__container">
                <header className="order-flow__heading">
                    {step < 2 && <>
                        <Breadcrumbs className="order-flow__crumb" items={[{ label: "장바구니", to: "/cart" }, ...(step === 1 ? [{ label: "주문/결제" }] : [])]} />
                        <h1>{english}</h1>
                    </>}
                    <div className="order-flow__heading-row">
                        {step < 2 && <span>{steps[step].title}</span>}
                        <ol className="order-flow__steps" aria-label={status ? "현재 위치" : "주문 진행 단계"}>
                            {(status ? ["마이페이지", "주문 내역", "주문 현황"] : ["장바구니", "주문/결제", "완료"]).map((label, index) => (
                                <li key={label} aria-current={index === step ? "step" : undefined}>
                                    {index === 0 && step !== 0 ? <Link to={status ? "/mypage" : "/cart"}>{label}</Link> :
                                        status && index === 1 ? <Link to="/mypage?section=orders">{label}</Link> : label}
                                </li>
                            ))}
                        </ol>
                    </div>
                </header>
                {children}
            </div>
        </section>
    );
}

type ItemControls = {
    selection?: (item: CartItem) => ReactNode;
    actions?: (item: CartItem) => ReactNode;
    remove?: (item: CartItem) => ReactNode;
    // 상품 이름 아래 한 줄 설명을 바꿀 때 쓴다(주문서 요약: 배송 방법 · 수량 · 개당 가격)
    describe?: (item: CartItem) => ReactNode;
};

export function OrderItems({ items, selection, actions, remove, describe }: { items: readonly CartItem[] } & ItemControls) {
    return (
        <ul className="order-items">
            {items.map((item) => (
                <li className="order-item" key={item.id}>
                    {selection?.(item)}
                    <div className="order-item__media">
                        {item.image ? <ProductThumbnail src={item.image} /> : <Bike size={64} strokeWidth={1.25} aria-hidden="true" />}
                    </div>
                    <div className="order-item__info">
                        <h3>{item.productId ? <Link to={`/products/${item.productId}`}>{item.name}</Link> : item.name}</h3>
                        {!!item.options?.length && <p className="order-item__options">{item.options.join(" / ")}</p>}
                        <p>{describe ? describe(item) : selection ? [shippingMethods[itemShipping(item)], item.productId && `제품 번호 ${item.productId}`].filter(Boolean).join(" · ") : `수량 ${item.quantity}개`}</p>
                    </div>
                    {actions?.(item)}
                    <div className="order-item__amount"><strong>{won.format(item.price * item.quantity)}</strong>
                        {selection && <small>개당 {won.format(item.price)}</small>}
                    </div>
                    {remove?.(item)}
                </li>
            ))}
        </ul>
    );
}

export function OrderTotals({ totals, title = "결제 요약", totalLabel = "결제 금액", items, before, children, shipping, describe }: {
    totals: ReturnType<typeof calculateTotals>; title?: string; totalLabel?: string; describe?: ItemControls["describe"];
    items?: readonly CartItem[]; before?: ReactNode; children?: ReactNode; shipping?: Order["shipping"] | "mixed";
}) {
    return (
        <section className="order-summary">
            <header><h2>{title}</h2>{items && <small>상품 {items.length}개</small>}</header>
            {before}
            {items && <OrderItems items={items} describe={describe} />}
            <dl>
                <div><dt>상품 소계</dt><dd>{won.format(totals.subtotal)}</dd></div>
                <div><dt>쿠폰 할인</dt><dd className="order-summary__discount">−{won.format(totals.discount)}</dd></div>
                <div><dt>{shipping === "mixed" ? "배송비 · 매장 수령" : shipping === "pickup" ? "매장 수령" : "배송비"}</dt><dd>무료</dd></div>
                <div className="order-summary__total"><dt>{totalLabel}</dt><dd>{won.format(totals.total)}</dd></div>
            </dl>
            {children}
        </section>
    );
}

export function OrderReceipt({ order }: { order: Order }) {
    const pickupItems = order.items.filter(item => (item.preferredShipping ?? order.shipping) === "pickup");
    const deliveryItems = order.items.filter(item => (item.preferredShipping ?? order.shipping) === "delivery");
    const mixed = pickupItems.length > 0 && deliveryItems.length > 0;
    const pickup = order.shipping === "pickup";
    const finished = order.status === "배송 완료";
    const ended = order.status === "취소" || order.status === "반품";
    const labels = mixed ? ["주문 접수", "배송 · 수령 준비", "배송 · 수령 완료"] : pickup ? ["주문 접수", "매장 도착 · 수령 가능", "수령 완료"] : ["주문 접수", "배송 중", "배송 완료"];
    return <section className="order-block order-receipt">
        {ended ? <p role="status">{order.status} 완료</p> : <ol className="order-receipt__steps" aria-label="주문 진행 상태">
            {labels.map((label, index) => <li key={label} aria-current={index === (finished ? 2 : 0) ? "step" : undefined}>{label}</li>)}
        </ol>}
        {deliveryItems.length > 0 && <><h2>집 배송</h2><OrderItems items={deliveryItems} /></>}
        {pickupItems.length > 0 && <><h2>매장 수령</h2><OrderItems items={pickupItems} /></>}
        {order.pickupStore && <div className="order-note"><strong>픽업 매장 · {order.pickupStore}</strong>
            {order.pickupAddress && <p>{order.pickupAddress}</p>}
            {order.pickupFitting && <p>매장 수령 피팅 쿠폰 · 시연 혜택</p>}
        </div>}
        <p className="order-hint">{mixed ? "택배 배송 · 매장 수령" : shippingMethods[order.shipping]} · {order.payment} · 가상 결제</p>
    </section>;
}
