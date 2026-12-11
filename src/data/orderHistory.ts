import { calculateTotals, type CartItem, type Order, type OrderStatus } from "./commerce";
import { bikes } from "./products";

export const orderStatusLabels: Record<OrderStatus, string> = {
    진행중: "주문 접수",
    "배송 완료": "배송 완료",
    취소: "취소 완료",
    반품: "반품 완료",
};

// 진행중 주문은 주문 시각부터 5분마다 다음 단계로 넘어가고, 마지막 단계에서 배송 완료가 된다
export const orderStepInterval = 5 * 60 * 1000;
const orderProgressLabels = ["주문 접수", "배송 준비중", "배송 중"] as const;

export function orderProgress(order: Order, now: number): { status: OrderStatus; label: string } {
    const status = order.status ?? "진행중";
    if (status !== "진행중") return { status, label: orderStatusLabels[status] };
    const placed = Date.parse(order.date);
    const step = Number.isNaN(placed) ? 0 : Math.floor(Math.max(0, now - placed) / orderStepInterval);
    return step < orderProgressLabels.length
        ? { status, label: orderProgressLabels[step] }
        : { status: "배송 완료", label: orderStatusLabels["배송 완료"] };
}

const examples = [
    { id: "DEMO-ORDER-001", productId: "4293534", status: "진행중", date: "2026-12-04" },
    { id: "DEMO-ORDER-002", productId: "roubaix-sl8-comp", status: "배송 완료", date: "2026-11-24" },
    { id: "DEMO-ORDER-003", productId: "4293529", status: "취소", date: "2026-11-19" },
    { id: "DEMO-ORDER-004", productId: "roubaix-sl8-comp", status: "반품", date: "2026-11-12" },
] as const;

export const exampleOrders: Order[] = examples.flatMap(({ id, productId, status, date }) => {
    const bike = bikes.find((product) => product.id === productId);
    if (!bike || bike.price === null) return [];
    const items: CartItem[] = [{
        id: productId, productId, name: bike.name, price: bike.price, quantity: 1,
        image: bike.image, options: ["사이즈 54"],
    }];
    return [{ id, status, date, items, shipping: "delivery", payment: "신용카드", totals: calculateTotals(items) }];
});
