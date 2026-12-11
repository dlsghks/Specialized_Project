import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { OrderPage, OrderReceipt, OrderTotals } from "../../components/commerce/OrderFlow";
import { useGuestOrder } from "../../data/commerce/useGuestOrder";
import { isMixedOrder, useShop } from "../../data/commerce";

export function GuestOrderLookup() {
    const [number, setNumber] = useState("");
    const navigate = useNavigate();
    return <OrderPage step={2} title="비회원 주문 조회">
        <form className="order-block" onSubmit={(event) => {
            event.preventDefault();
            if (number.trim()) navigate(`/guest-orders/${encodeURIComponent(number.trim().toUpperCase())}`);
        }}>
            <h2>비회원 주문 조회</h2>
            <p>주문에 사용한 때 받은 주문번호를 입력해 주세요.</p>
            <label className="order-field">주문번호<input required value={number} onChange={(event) => setNumber(event.target.value)} autoComplete="off" spellCheck={false} /></label>
            <button className="order-button order-button--primary" type="submit" disabled={!number.trim()}>조회하기</button>
        </form>
    </OrderPage>;
}

export function OrderDetail({ guest = false }: { guest?: boolean }) {
    const { id } = useParams();
    const [params] = useSearchParams();
    const showShipping = params.get("view") === "shipping";
    const member = useShop();
    const guestOrder = useGuestOrder(guest ? id : undefined);
    const { order, loading, error } = guest ? guestOrder : { ...member, order: member.orders.find((entry) => entry.id === id && entry.ownerId) };

    return (
        <OrderPage step={2} title="주문 상세">
            {order ? (
                <>
                    <div className="order-complete">
                        <h1>주문 현황</h1>
                        <p>상품별 배송과 매장 수령 상태를 확인할 수 있어요.</p>
                        <div className="order-number">주문번호 <b>{order.id}</b></div>
                    </div>
                    <div className="order-flow__receipt">
                        <OrderReceipt order={order} />
                        {order.deliveryNote && <p className="order-note">배송 요청사항 · {order.deliveryNote}</p>}
                        {showShipping && <p className="order-note">{isMixedOrder(order) ? "매장 수령 상품은 위 픽업 매장에서 수령해 주세요. 배송 상품의 운송장 정보는 아직 등록되지 않았어요." : order.shipping === "pickup" ? `픽업 매장 · ${order.pickupStore ?? "미지정"}` : "등록된 운송장 정보가 없어요."}</p>}
                        <OrderTotals shipping={isMixedOrder(order) ? "mixed" : order.shipping} totals={order.totals}>
                            <div className="order-flow__actions">
                                <Link className="order-button" to="/products">쇼핑 계속하기</Link>
                                <Link className="order-button order-button--primary" to={guest ? "/guest-orders" : "/mypage?section=orders"}>{guest ? "다른 비회원 주문 조회" : "주문 내역 보기"}</Link>
                            </div>
                        </OrderTotals>
                    </div>
                </>
            ) : <p className="order-empty">{loading ? "주문 내역을 불러오는 중…" : error ? "주문 내역을 불러오지 못했어요." : "주문을 찾을 수 없어요."}</p>}
        </OrderPage>
    );
}
