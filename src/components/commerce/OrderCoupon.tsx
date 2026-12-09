import { useState } from "react";
import { amountInWon, demoCoupon } from "../../data/commerce";

export function OrderCoupon({ applied, onChange, member = false }: { applied: boolean; member?: boolean; onChange: (applied: boolean) => void }) {
    const [code, setCode] = useState(applied ? "DEMO" : "");
    const [error, setError] = useState(false);
    const apply = () => {
        if (applied) { onChange(false); return; }
        if (!code.trim()) return;
        const valid = code.trim().toUpperCase() === "DEMO";
        setError(!valid);
        onChange(valid);
    };
    return <div className="order-coupon">
        <label htmlFor="order-coupon-code">쿠폰 코드</label>
        <div>
            <input id="order-coupon-code" value={code} placeholder="쿠폰 코드를 입력해 주세요" disabled={applied}
                aria-invalid={error} aria-describedby="order-coupon-message" onChange={(event) => { setCode(event.target.value); setError(false); }}
                onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); apply(); } }} />
            <button className="order-button" type="button" disabled={!code.trim()} onClick={apply}>{applied ? "해제" : "적용"}</button>
        </div>
        {member && <button className="order-button" type="button" disabled={applied} onClick={() => {
            setCode("DEMO"); setError(false); onChange(true);
        }}>보유 쿠폰 적용 · {amountInWon(demoCoupon)}</button>}
        <small id="order-coupon-message" role="status" data-error={error}>{error ? "사용할 수 없는 쿠폰 코드예요." : applied ? `${amountInWon(demoCoupon)} 할인 쿠폰이 적용됐어요.` : "테스트 쿠폰 코드 DEMO"}</small>
    </div>;
}
