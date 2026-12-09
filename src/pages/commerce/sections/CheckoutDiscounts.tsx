import { OrderCoupon } from "../../../components/commerce/OrderCoupon";

export function CheckoutDiscounts({ coupon, member, pickup, pickupFitting, availablePoints, usedPoints,
    onCouponChange, onPickupFittingChange, onPointsChange }: {
    coupon: boolean; member?: boolean; pickup: boolean; pickupFitting: boolean; availablePoints: number; usedPoints: number;
    onCouponChange: (applied: boolean) => void; onPickupFittingChange: (applied: boolean) => void; onPointsChange: (points: number) => void;
}) {
    return <section className="order-block">
        <header className="order-block__heading"><h2>쿠폰 · 할인</h2><p>장바구니에서 적용한 쿠폰을 여기에서 확인하고 바꿀 수 있어요.</p></header>
        <OrderCoupon applied={coupon} onChange={onCouponChange} member={member} />
        {pickup && <label className="order-checkbox order-pickup-benefit">
            <input type="checkbox" checked={pickupFitting} onChange={(event) => onPickupFittingChange(event.target.checked)} />
            <span><strong>매장 수령 전용 피팅 쿠폰</strong><small>선택하면 시연 주문 내역에 피팅 혜택이 표시돼요.</small></span>
        </label>}
        <details className="order-points">
            <summary>보유 포인트 {availablePoints.toLocaleString("ko-KR")}P · {availablePoints ? "사용 가능" : "사용할 수 있는 포인트 없음"}</summary>
            <div className="order-form-action">
                <label className="order-field">포인트<input type="number" min={0} max={availablePoints} disabled={!availablePoints} step={1}
                    value={usedPoints} onChange={(event) => onPointsChange(Number(event.target.value))} /></label>
                <button className="order-button" type="button" disabled={!availablePoints} onClick={() => onPointsChange(availablePoints)}>전액 사용</button>
            </div>
        </details>
    </section>;
}
