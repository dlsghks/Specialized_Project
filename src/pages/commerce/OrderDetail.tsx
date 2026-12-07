import { Link, useParams, useSearchParams } from "react-router-dom";
import { OrderPage, OrderReceipt, OrderTotals } from "../../components/commerce/OrderFlow";
import { useShop } from "../../data/commerce";

import { exampleOrders } from "../../data/orderHistory";

export function OrderDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const showShipping = params.get("view") === "shipping";
    const { orders } = useShop();
    const order = orders.find((entry) => entry.id === id) ?? exampleOrders.find((entry) => entry.id === id);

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
                        {showShipping && <p className="order-note">{order.shipping === "pickup" ? `픽업 매장 · ${order.pickupStore ?? "미지정"}` : "등록된 운송장 정보가 없어요."}</p>}
                        <OrderTotals totals={order.totals}>
                            <div className="order-flow__actions">
                                <Link className="order-button" to="/products">쇼핑 계속하기</Link>
                                <Link className="order-button order-button--primary" to="/mypage?section=orders">주문 내역 보기</Link>
                            </div>
                        </OrderTotals>
                    </div>
                </>
            ) : <p className="order-empty">주문을 찾을 수 없어요.</p>}
        </OrderPage>
    );
}
