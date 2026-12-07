import { Link, useParams, useSearchParams } from "react-router-dom";
import { OrderPage, OrderReceipt, OrderTotals } from "../components/commerce/OrderFlow";
import { useShop } from "../data/commerce";

import { exampleOrders, orderStatusLabels } from "../data/orderHistory";

export function OrderDetail() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const showShipping = params.get("view") === "shipping";
    const { orders } = useShop();
    const order = orders.find((entry) => entry.id === id) ?? exampleOrders.find((entry) => entry.id === id);

    return (
        <OrderPage step={2} title="주문 상세">
            {order ? (
                <div className="order-flow__columns">
                    <div>
                        <p className="order-detail__number">주문번호 {order.id} · {new Date(order.date).toLocaleDateString("ko-KR")}</p>
                        {showShipping && <section className="order-detail__number" aria-label="수령 상태">
                            <strong>{orderStatusLabels[order.status ?? "진행중"]}</strong>
                            <p>{order.shipping === "pickup" ? `픽업 매장 · ${order.pickupStore ?? "미지정"}` : "등록된 운송장 정보가 없어요."}</p>
                        </section>}
                        <OrderReceipt order={order} />
                        {!exampleOrders.includes(order) && <Link className="order-button order-shop-link" to={`/order-complete?order=${order.id}`}>결제 완료 화면</Link>}
                    </div>
                    <aside aria-label="주문 결제 요약"><OrderTotals totals={order.totals} /></aside>
                </div>
            ) : <p className="order-empty">주문을 찾을 수 없어요.</p>}
        </OrderPage>
    );
}
