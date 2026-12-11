import { Check } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { OrderPage, OrderReceipt, OrderTotals } from "../../components/commerce/OrderFlow";
import { useGuestOrder } from "../../data/commerce/useGuestOrder";
import { isMixedOrder, useShop } from "../../data/commerce";

export function OrderComplete() {
    const { state } = useLocation();
    const [search] = useSearchParams();
    const { orders, loading: shopLoading, error: shopError } = useShop();
    const id = search.get("order");
    const guest = search.get("guest") === "1";
    const guestOrder = useGuestOrder(guest ? id ?? undefined : undefined);
    const order = guest ? guestOrder.order : id ? orders.find((entry) => entry.id === id) : orders[0];
    const loading = guest ? guestOrder.loading : shopLoading;
    const error = guest ? guestOrder.error : shopError;

    return (
        <OrderPage step={2}>
            {order ? (
                <>
                    <div className="order-complete">
                        <span><Check size={36} aria-hidden="true" /></span>
                        <h1>주문이 완료되었어요</h1>
                        <p>주문 내역에서 배송과 매장 수령 상태를 확인할 수 있어요.</p>
                        {guest && <p>{state?.lookupUnavailable
                            ? "전화번호 조회 정보를 저장하지 못했어요. 주문번호를 꼭 보관해 주세요."
                            : "다른 기기에서 조회하거나 브라우저 데이터를 지울 경우를 대비해 주문번호를 보관해 주세요."}</p>}
                        <div className="order-number">주문번호 <b>{order.id}</b></div>
                    </div>
                    <div className="order-flow__receipt">
                        <OrderReceipt order={order} />
                        {order.deliveryNote && <p className="order-note">배송 요청사항 · {order.deliveryNote}</p>}
                        <OrderTotals shipping={isMixedOrder(order) ? "mixed" : order.shipping} totals={order.totals}>
                            <div className="order-flow__actions">
                                <Link className="order-button" to="/products">쇼핑 계속하기</Link>
                                <Link className="order-button order-button--primary" to={`/${order.ownerId ? "mypage/orders" : "guest-orders"}/${order.id}`}>{order.ownerId ? "주문 내역 보기" : "비회원 주문 상세 보기"}</Link>
                            </div>
                        </OrderTotals>
                    </div>
                </>
            ) : (
                <div className="order-empty">
                    <p>{loading ? "주문 내역을 불러오는 중…" : error ? "주문 내역을 불러오지 못했어요." : "완료된 주문을 찾을 수 없어요."}</p>
                    <Link className="order-button order-shop-link" to="/cart">장바구니로</Link>
                </div>
            )}
        </OrderPage>
    );
}
