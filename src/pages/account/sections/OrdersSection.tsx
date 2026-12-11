import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { saveAccountEntry } from "../../../data/accountActivity";
import { amountInWon, isMixedOrder, shippingMethods, type Order } from "../../../data/commerce";
import { orderStatusLabels } from "../../../data/orderHistory";
import { bikes } from "../../../data/products";
import { Empty, OrderBikePhoto } from "./SectionUI";
import { shortDate } from "./sectionNavigation";
import type { Action, RenderTabs, RenderPage } from "./sectionTypes";

export function OrdersSection({ visibleOrders, ordersLoading, ordersError, uid, filter, tabs, paged, setAction, report }: {
    visibleOrders: Order[]; ordersLoading: boolean; ordersError: boolean; uid: string;
    filter: string; tabs: RenderTabs; paged: RenderPage; setAction: (action: Action) => void; report: (message: string) => void;
}) {
    const rows = visibleOrders.filter((order) =>
        filter === "전체" || (order.status ?? "진행중") === filter,
    );
    return <>
        {tabs(["전체", "진행중", "배송 완료", "취소", "반품"])}
        {ordersError && <p role="alert">계정 주문 내역을 불러오지 못했어요.</p>}
        {rows.length ? paged(rows, 4, "주문 내역 페이지", (pageRows) => <div className="my-account__rows">{pageRows.map((order) => {
            const status = order.status ?? "진행중";
            const showShipping = status === "진행중" || status === "배송 완료";
            return <article className="my-account__order" key={order.id} data-progress={status === "진행중"}>
            <details open={order.items.length === 1 || isMixedOrder(order) || undefined}>
                <summary>{shortDate(order.date)} <span>대표 주문번호 {order.id}</span></summary>
                {order.items.map((item) => {
                    const isBike = bikes.some((bike) => bike.id === item.productId || bike.id === item.id);
                    const reviewQuery = new URLSearchParams({ purchase: order.id + ":" + item.id });
                    return <div className="my-account__row" key={item.id}>
                        <span className="my-account__status">{orderStatusLabels[status]}</span><OrderBikePhoto image={item.image} title={item.name} />
                        <div className="my-account__order-info">
                            <h3>{item.name}</h3>
                            <p>{[shippingMethods[item.preferredShipping ?? order.shipping], ...(item.options ?? []), `수량 ${item.quantity}`].join(" · ")}</p>
                            <strong>{status === "취소" ? "취소 금액 " : status === "반품" ? "환불 금액 " : ""}{amountInWon(item.price * item.quantity)}</strong>
                        </div>
                        <div className="my-account__order-actions">
                            {status === "배송 완료" && isBike && <Link className="my-account__button my-account__button--danger" to={`/community/reviews/write?${reviewQuery}`}>상품 리뷰 쓰기</Link>}
                            {status === "배송 완료" && <Link className="my-account__button" to="/info/returns">반품·환불 안내</Link>}
                            <Link className={`my-account__button${showShipping && isBike ? " my-account__button--outline" : ""}`} to={`/mypage/orders/${order.id}${showShipping && isBike ? "?view=shipping" : ""}`}>{showShipping && isBike ? ((item.preferredShipping ?? order.shipping) === "pickup" ? "픽업 정보" : "배송 조회") : "주문 상세"}</Link>
                        </div>
                    </div>;
                })}
            </details>
            <button className="my-account__order-remove" type="button" aria-label={`주문 ${order.id} 내역 삭제`} onClick={() => setAction({ title: "주문 내역을 삭제할까요?", text: "마이페이지 목록에서 이 내역을 숨깁니다.", danger: true,
                run: () => { saveAccountEntry(uid, "hidden-orders", { id: order.id, title: "숨긴 주문" }); report("주문 내역을 숨겼어요."); } })}><X size={18} aria-hidden="true" /></button>
        </article>})}</div>) : ordersLoading ? <p role="status">주문 내역을 불러오는 중…</p> : <Empty message="해당 조건의 주문 내역이 없어요." to="/products" label="상품 둘러보기" />}
    </>;
}
