import { Store, Truck } from "lucide-react";
import { itemShipping, type CartItem, type ShippingMethod } from "../../data/commerce";

export function FulfillmentOptions({ value, items, onChange }: {
    value: ShippingMethod | "all";
    items: readonly CartItem[];
    onChange: (value: ShippingMethod | "all") => void;
}) {
    const pickup = items.filter(item => itemShipping(item) === "pickup").length;
    return <div className="order-cart__fulfillment" role="group" aria-label="수령 방법 필터">
        <button className="order-button" type="button" aria-pressed={value === "all"} onClick={() => onChange("all")}>전체 ({items.length})</button>
        <button className="order-button" type="button" aria-pressed={value === "delivery"} onClick={() => onChange("delivery")}><Truck size={20} aria-hidden="true" /> 집 배송 ({items.length - pickup})</button>
        <button className="order-button" type="button" aria-pressed={value === "pickup"} onClick={() => onChange("pickup")}><Store size={20} aria-hidden="true" /> 매장 수령 ({pickup})</button>
    </div>;
}
