import { useEffect, useState } from "react";
import { getAccountUser } from "../../../data/accountActivity";
import { couponCatalog, couponUnavailable, findCouponCode, readIssuedCoupons, writeIssuedCoupons, type CouponChoice } from "../../../data/commerce/coupons";
import { CheckoutSectionHeading } from "./CheckoutSectionHeading";

type Issued = Exclude<CouponChoice, "">;

// 쿠폰 · 할인: 쿠폰 코드를 입력하면 쿠폰이 발급돼 보유 쿠폰에 추가되고, 보유 쿠폰 중 하나를 골라 쓴다
export function CheckoutDiscounts({ coupon, pickup, subtotal, onCouponChange }: {
    coupon: CouponChoice; pickup: boolean; subtotal: number;
    onCouponChange: (coupon: CouponChoice) => void;
}) {
    const [uid, setUid] = useState("");
    // 장바구니에서 DEMO 쿠폰을 적용하고 넘어왔다면 발급된 쿠폰으로 보여 준다
    const [held, setHeld] = useState<Issued[]>(coupon ? [coupon] : []);
    const [code, setCode] = useState("");
    const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

    useEffect(() => {
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            setUid(user.uid);
            setHeld((current) => {
                const merged = [...new Set([...readIssuedCoupons(user.uid), ...current])];
                writeIssuedCoupons(user.uid, merged);
                return merged;
            });
        }).catch(() => {});
        return () => { active = false; };
    }, []);

    const issue = () => {
        const id = findCouponCode(code);
        if (!id) { setMessage({ text: "사용할 수 없는 쿠폰 코드예요.", error: true }); return; }
        setCode("");
        if (held.includes(id)) {
            setMessage({ text: "이미 받은 쿠폰이에요." });
        } else {
            const next = [...held, id];
            setHeld(next);
            if (uid) writeIssuedCoupons(uid, next);
            setMessage({ text: `${couponCatalog[id].name} 쿠폰이 발급됐어요.` });
        }
        if (!couponUnavailable(id, { subtotal, pickup })) onCouponChange(id);
    };

    return <section className="order-block">
        <CheckoutSectionHeading title="쿠폰 · 할인" description="쿠폰 코드를 입력하면 쿠폰이 발급되고 바로 적용돼요." />
        {held.length > 0 && <fieldset className="order-coupons">
            <legend>보유 쿠폰 <strong>{held.length}장</strong></legend>
            {held.map((id) => {
                const { name, terms, benefit } = couponCatalog[id];
                const reason = couponUnavailable(id, { subtotal, pickup });
                return <label className="order-coupons__item" key={id} data-disabled={Boolean(reason) || undefined}>
                    <input type="radio" name="checkout-coupon" checked={coupon === id} disabled={Boolean(reason)} onChange={() => onCouponChange(id)} />
                    <span className="order-coupons__info"><strong>{name}</strong><small>{terms}</small>{reason && <em>{reason}</em>}</span>
                    <b>{benefit}</b>
                </label>;
            })}
            <label className="order-coupons__item">
                <input type="radio" name="checkout-coupon" checked={coupon === ""} onChange={() => onCouponChange("")} />
                <span className="order-coupons__info"><strong>쿠폰 사용 안 함</strong></span>
            </label>
        </fieldset>}
        <div className="order-coupon">
            <label htmlFor="order-coupon-code">쿠폰 코드</label>
            <div>
                <input id="order-coupon-code" value={code} placeholder="쿠폰 코드를 입력해 주세요" aria-invalid={message?.error || undefined}
                    aria-describedby="order-coupon-message" onChange={(event) => { setCode(event.target.value); setMessage(null); }}
                    onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (code.trim()) issue(); } }} />
                <button className="order-button" type="button" disabled={!code.trim()} onClick={issue}>적용</button>
            </div>
            <small id="order-coupon-message" role="status" data-error={message?.error}>{message?.text ?? "테스트 쿠폰 코드 DEMO · RIDE50K · NEW10 · PICKUP_FIT"}</small>
        </div>
    </section>;
}
