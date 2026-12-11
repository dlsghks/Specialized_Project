import { PickupStoreDialog, type PickupStore } from "../commerce/PickupStoreDialog";
import type { ShippingMethod } from "../../data/commerce";
import type { ProductSize } from "../../data/productTypes";

const choices = [
    ["delivery", "집으로 수령"],
    ["pickup", "매장 수령"],
] as const;

export function ProductFulfillment({ value, size, needsSize, onChange, store, onStoreChange }: {
    value: ShippingMethod;
    size: ProductSize | null;
    needsSize: boolean;
    onChange: (value: ShippingMethod) => void;
    store: PickupStore | null;
    onStoreChange: (value: PickupStore) => void;
}) {
    return <div className="product-fulfillment" id="product-option-shipping">
        <fieldset>
            <legend>배송 방법</legend>
            <div className="product-fulfillment__choices">
                {choices.map(([method, label]) => <button key={method} type="button"
                    aria-pressed={value === method} onClick={() => onChange(method)}>{label}</button>)}
            </div>
        </fieldset>
        {value === "pickup" ? <div className="product-fulfillment__store">
            <div><strong>대리점에서 수령하기</strong><p>{store ? [store.name, store.address].filter(Boolean).join(" · ") : "가까운 대리점에서 수령할 수 있어요."}</p><PickupStoreDialog value={store} onChange={onStoreChange} trigger="detail" /></div>
            <div><strong>오늘 수령 가능 여부</strong><p>{size !== null ? `${size} 사이즈 재고를 매장에 문의해 주세요.` :
                needsSize ? "사이즈 선택 후 수령할 매장에 재고를 문의해 주세요." : "수령할 매장에 상품 재고를 문의해 주세요."}</p></div>
        </div> : <div className="product-fulfillment__store">
            <div><strong>입력한 주소로 배송받기</strong><p>주문·결제 단계에서 배송지를 입력할 수 있어요.</p></div>
        </div>}
    </div>;
}
