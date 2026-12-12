import { ChevronDown, ChevronUp, Info, X } from "lucide-react";
import { useEffect, useState, type ComponentProps } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../../../components/account/ConfirmDialog";
import { readAccountList, saveAccountEntry, writeAccountList } from "../../../data/accountActivity";
import { amountInWon, shippingMethods, type CartItem, type Order } from "../../../data/commerce";
import { orderProgress } from "../../../data/orderHistory";
import { ReturnRequestDialog, type ReturnRequest } from "./ReturnRequestDialog";
import { Empty, OrderBikePhoto } from "./SectionUI";
import { shortDate } from "./sectionNavigation";
import type { RenderTabs, RenderPage } from "./sectionTypes";

// 진행중 주문은 주문 접수 단계만 주문 접수 탭에, 그 뒤 단계(배송 준비중·배송 중)는 배송 준비중 탭에 모은다. 기존 진행중 필터 주소는 그대로 쓴다
const tabLabels = { 진행중: "배송 준비중", 취소: "취소 완료", 반품: "반품 완료" };
const returnSteps = ["반품 접수", "회수 완료", "환불 완료"] as const;

export function OrdersSection({ visibleOrders, ordersLoading, ordersError, uid, filter, tabs, paged, report, showReturns }: {
    visibleOrders: Order[]; ordersLoading: boolean; ordersError: boolean; uid: string;
    filter: string; tabs: RenderTabs; paged: RenderPage; report: (message: string, detail?: string) => void; showReturns: () => void;
}) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30_000);
        return () => window.clearInterval(timer);
    }, []);
    // 반품·환불을 신청한 주문은 반품 접수 단계로 보여 주고, 원래 반품 상태인 주문은 환불까지 끝난 것으로 본다
    // 주문 취소는 배송이 시작되기 전(주문 접수·배송 준비중)까지만 할 수 있다
    const returns = new Set(readAccountList(uid, "returns").map(({ id }) => id));
    const cancels = new Set(readAccountList(uid, "cancels").map(({ id }) => id));
    const rows = visibleOrders.flatMap((order) => {
        const progress = orderProgress(order, now);
        const requested = returns.has(order.id);
        const canceled = cancels.has(order.id);
        const status = canceled ? "취소" : requested ? "반품" : progress.status;
        const label = canceled ? "취소 완료" : requested ? returnSteps[0] : progress.label;
        const returnStep = requested ? 1 : status === "반품" ? returnSteps.length : 0;
        const cancelable = status === "진행중" && label !== "배송 중";
        const tab = status === "진행중" && label === "주문 접수" ? "주문 접수" : status;
        return filter === "전체" || tab === filter ? [{ order: { ...order, status }, label, returnStep, cancelable }] : [];
    });
    const [confirm, setConfirm] = useState<Omit<ComponentProps<typeof ConfirmDialog>, "onClose"> | null>(null);
    const itemCount = (order: Order) => `주문번호 ${order.id} · 상품 ${order.items.length}개`;
    const confirmed = (run: () => void) => () => { setConfirm(null); run(); };
    const [returning, setReturning] = useState<{ order: Order; item: CartItem } | null>(null);
    const requestReturn = (order: Order, item: CartItem, request: ReturnRequest) => {
        saveAccountEntry(uid, "returns", { id: order.id, title: item.name, details: item.id, date: new Date().toISOString(), status: returnSteps[0],
            fields: { 반품사유: request.reason, 회수방법: request.pickup, 상세사유: request.detail } });
        setReturning(null);
        showReturns();
        report("반품·환불 신청을 완료했어요.", "회수 일정이 정해지면 안내드려요.");
    };
    // 반품 철회 팝업에는 반품을 신청한 상품의 이름·옵션·수량을 보여 준다
    const returnedItem = (order: Order) => {
        const itemId = readAccountList(uid, "returns").find(({ id }) => id === order.id)?.details;
        const item = order.items.find(({ id }) => id === itemId) ?? order.items[0];
        return [item.name, ...(item.options ?? []), `수량 ${item.quantity}`].join(" · ");
    };
    const withdraw = (order: Order) => setConfirm({ title: "반품을 철회할까요?", text: "철회하면 반품 접수가 취소되고 배송 완료 상태로 돌아가요.", target: returnedItem(order), confirmLabel: "철회하기",
        onConfirm: confirmed(() => { writeAccountList(uid, "returns", readAccountList(uid, "returns").filter(({ id }) => id !== order.id)); report("반품 신청을 철회했어요."); }) });
    const cancel = (order: Order) => setConfirm({ title: "주문을 취소할까요?", text: "취소하면 결제한 수단으로 환불돼요.", target: itemCount(order), confirmLabel: "주문 취소", danger: true,
        onConfirm: confirmed(() => { saveAccountEntry(uid, "cancels", { id: order.id, title: "취소한 주문", date: new Date().toISOString() }); report("주문을 취소했어요.", "환불은 영업일 기준 3~5일 안에 완료돼요."); }) });
    const remove = (order: Order) => setConfirm({ title: "주문내역을 삭제할까요?", text: "목록에서 이 주문과 포함된 상품이 모두 숨겨져요.", target: itemCount(order), confirmLabel: "삭제", danger: true,
        onConfirm: confirmed(() => { saveAccountEntry(uid, "hidden-orders", { id: order.id, title: "숨긴 주문" }); report("주문내역에서 삭제했어요.", `전체 목록에 주문 ${visibleOrders.length - 1}건이 남아 있어요.`); }) });
    return <>
        {tabs(["전체", "주문 접수", "진행중", "배송 완료", "취소", "반품"], undefined, tabLabels)}
        <p className="my-account__order-notice"><Info size={20} aria-hidden="true" />구매내역은 최대 1년까지 확인할 수 있습니다.</p>
        {ordersError && <p role="alert">계정 주문 내역을 불러오지 못했어요.</p>}
        {rows.length ? paged(rows, 4, "주문 내역 페이지", (pageRows) => <div className="my-account__rows">
            {pageRows.map(({ order, label, returnStep, cancelable }) => <OrderCard key={order.id} order={order} label={label} returnStep={returnStep} cancelable={cancelable}
                onRemove={() => remove(order)} onReturn={(item) => setReturning({ order, item })} onWithdraw={() => withdraw(order)} onCancel={() => cancel(order)} />)}
        </div>) : ordersLoading ? <p role="status">주문 내역을 불러오는 중…</p> : <Empty message="해당 조건의 주문 내역이 없어요." to="/products" label="상품 둘러보기" />}
        {returning && <ReturnRequestDialog item={returning.item} onClose={() => setReturning(null)}
            onSubmit={(request) => requestReturn(returning.order, returning.item, request)} />}
        {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
    </>;
}

type ReturnHandlers = { returnStep: number; cancelable: boolean; onReturn: (item: CartItem) => void; onWithdraw: () => void; onCancel: () => void };

function OrderCard({ order, label, onRemove, ...handlers }: { order: Order; label: string; onRemove: () => void } & ReturnHandlers) {
    const status = order.status ?? "진행중";
    const [expanded, setExpanded] = useState(false);
    const [first] = order.items;
    const count = order.items.length;
    const extra = count - 1;

    return <article className="my-account__order" data-progress={status === "진행중"}>
        <header className="my-account__order-header">
            <p>{shortDate(order.date)} <span>대표 주문번호 {order.id}</span></p>
            <button className="my-account__order-remove" type="button" aria-label={`주문 ${order.id} 내역 삭제`} onClick={onRemove}><X size={20} aria-hidden="true" /></button>
        </header>
        {count <= 1 ? order.items.map((item) => <div className="my-account__row" key={item.id}>
            <span className="my-account__status">{label}</span>
            <OrderItem item={item} order={order} amountLabel={handlers.returnStep === 1 ? "" : undefined} />
            <OrderActions item={item} order={order} {...handlers} />
        </div>) : expanded ? <div className="my-account__order-group">
            <p className="my-account__order-group-title">{label} · 상품 {count}개</p>
            {order.items.map((item) => <div className="my-account__order-group-item" key={item.id}>
                <OrderItem item={item} order={order} amountLabel={handlers.returnStep === 1 ? "" : undefined} />
                <OrderActions item={item} order={order} {...handlers} />
            </div>)}
            <p className="my-account__order-total">결제 합계 {amountInWon(order.totals.total)}</p>
            <button className="my-account__button my-account__order-toggle my-account__order-collapse" type="button" aria-expanded onClick={() => setExpanded(false)}>
                상품 {count}개 접기 <ChevronUp size={17} aria-hidden="true" />
            </button>
        </div> : <div className="my-account__row">
            <span className="my-account__status" data-summary>총 {order.items.length}건</span>
            <OrderItem item={first} order={order} title={`${first.name} 외 ${extra}개`}
                detail={`총 ${order.items.reduce((sum, item) => sum + item.quantity, 0)}개 상품`}
                amount={order.totals.total} amountLabel="결제 합계 " />
            <div className="my-account__order-actions">
                <button className="my-account__button my-account__order-toggle" type="button" aria-expanded={false} onClick={() => setExpanded(true)}>
                    상품 {count}개 펼쳐보기 <ChevronDown size={17} aria-hidden="true" />
                </button>
            </div>
        </div>}
        {handlers.returnStep > 0 && <ReturnProgress step={handlers.returnStep} />}
    </article>;
}

function OrderItem({ item, order, title = item.name, detail, amount = item.price * item.quantity, amountLabel }: {
    item: CartItem; order: Order; title?: string; detail?: string; amount?: number; amountLabel?: string;
}) {
    const status = order.status ?? "진행중";
    return <div className="my-account__order-product">
        <OrderBikePhoto image={item.image} title={item.name} />
        <div className="my-account__order-info">
            <div>
                <h3>{title}</h3>
                <p>{detail ?? [shippingMethods[item.preferredShipping ?? order.shipping], ...(item.options ?? []), `수량 ${item.quantity}`].join(" · ")}</p>
            </div>
            <strong>{amountLabel ?? (status === "취소" ? "취소 금액 " : status === "반품" ? "환불 금액 " : "")}{amountInWon(amount)}</strong>
        </div>
    </div>;
}

function ReturnProgress({ step }: { step: number }) {
    return <ol className="my-account__return-steps" aria-label="반품 진행 단계">
        {returnSteps.map((name, index) => <li key={name} data-done={index < step} aria-current={index === step - 1 ? "step" : undefined}>
            <span>{index + 1}</span>{name}
        </li>)}
    </ol>;
}

function OrderActions({ item, order, returnStep, cancelable, onReturn, onWithdraw, onCancel }: { item: CartItem; order: Order } & ReturnHandlers) {
    const status = order.status ?? "진행중";
    const reviewQuery = new URLSearchParams({ purchase: order.id + ":" + item.id });
    if (returnStep === 1) return <div className="my-account__order-actions">
        <button className="my-account__button" type="button" onClick={onWithdraw}>반품 철회</button>
        <Link className="my-account__button" to={`/mypage/orders/${order.id}?view=shipping`}>회수 조회</Link>
    </div>;
    const delivered = status === "배송 완료";
    const tracking = (status === "진행중" || delivered) && (item.preferredShipping ?? order.shipping) !== "pickup";
    // 진행 중 배송 조회만 빨간 테두리로 강조하고, 배송 완료 후에는 리뷰 쓰기를 주 버튼으로 둔다
    return <div className="my-account__order-actions">
        {delivered && <Link className="my-account__button my-account__button--danger" to={`/community/reviews/write?${reviewQuery}`}>상품 리뷰 쓰기</Link>}
        <Link className={`my-account__button${tracking && !delivered ? " my-account__button--outline" : ""}`} to={`/mypage/orders/${order.id}${tracking ? "?view=shipping" : ""}`}>{tracking ? "배송 조회" : "주문 상세"}</Link>
        {delivered && <button className="my-account__button" type="button" onClick={() => onReturn(item)}>반품·환불 신청</button>}
        {cancelable && <button className="my-account__button" type="button" onClick={onCancel}>주문 취소</button>}
    </div>;
}
