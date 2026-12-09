import { Store, Truck } from "lucide-react";
import type { ShippingMethod } from "../../data/commerce";

export function FulfillmentOptions({ value, pickupOnly, onChange }: {
    value: ShippingMethod;
    pickupOnly: boolean;
    onChange: (value: ShippingMethod) => void;
}) {
    return <div className="order-cart__fulfillment" role="group" aria-label="수령 방법">
        <button className="order-button" type="button" aria-pressed={value === "delivery"} disabled={pickupOnly} onClick={() => onChange("delivery")}><Truck size={20} aria-hidden="true" /> 집 배송</button>
        <button className="order-button" type="button" aria-pressed={value === "pickup"} onClick={() => onChange("pickup")}><Store size={20} aria-hidden="true" /> 매장 수령</button>
    </div>;
}
