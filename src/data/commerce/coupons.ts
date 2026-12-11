// 주문서 쿠폰. 코드를 입력하면 쿠폰이 발급돼 보유 쿠폰에 추가되고, 한 주문에는 쿠폰을 하나만 쓴다.
export type CouponChoice = "" | "DEMO" | "RIDE50K" | "NEW10" | "PICKUP_FIT";
type CouponId = Exclude<CouponChoice, "">;

// 발급 가능한 쿠폰 코드(시연용)
export const couponCatalog: Record<CouponId, { name: string; terms: string; benefit: string }> = {
    DEMO: { name: "DEMO · 1만 원 할인", terms: "테스트 쿠폰", benefit: "-₩10,000" },
    RIDE50K: { name: "RIDE50K · 5만 원 할인", terms: "30만 원 이상 구매 시 · 2026.12.31까지", benefit: "-₩50,000" },
    NEW10: { name: "신규 회원 10% 할인", terms: "최대 10만 원 · 2027.01.31까지", benefit: "-10%" },
    PICKUP_FIT: { name: "매장 수령 전용 피팅 쿠폰", terms: "매장 수령 주문에만 사용 가능 · 2027.02.28까지", benefit: "무료 피팅" },
};

export function findCouponCode(code: string): CouponId | undefined {
    const id = code.trim().toUpperCase();
    return id in couponCatalog ? id as CouponId : undefined;
}

// 회원이 발급받은 쿠폰은 계정별로 이 브라우저에 남긴다
const issuedKey = (uid: string) => `specialized-coupons-v1:${uid}`;
export function readIssuedCoupons(uid: string): CouponId[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(issuedKey(uid)) ?? "[]");
        return Array.isArray(saved) ? saved.filter((id): id is CouponId => typeof id === "string" && id in couponCatalog) : [];
    } catch { return []; }
}
export function writeIssuedCoupons(uid: string, ids: readonly CouponId[]) {
    localStorage.setItem(issuedKey(uid), JSON.stringify(ids));
}

// 쓸 수 없는 쿠폰이면 사유를, 쓸 수 있으면 빈 문자열을 돌려준다
export function couponUnavailable(id: CouponChoice, { subtotal, pickup }: { subtotal: number; pickup: boolean }) {
    if (id === "RIDE50K" && subtotal < 300_000) return "30만 원 이상 주문에만 사용할 수 있어요";
    if (id === "PICKUP_FIT" && !pickup) return "이 주문에는 사용할 수 없어요";
    return "";
}

// 쿠폰의 할인 금액. DEMO 쿠폰은 commerce.ts의 demoCoupon으로 계산한다.
export function heldCouponDiscount(coupon: boolean | CouponChoice, subtotal: number) {
    if (coupon === "RIDE50K") return subtotal >= 300_000 ? 50_000 : 0;
    if (coupon === "NEW10") return Math.min(100_000, Math.floor(subtotal * 0.1));
    return 0;
}
