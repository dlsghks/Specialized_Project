import { useState } from "react";
import { AccountDialog } from "./AccountDialog";
import { catalogCartItem } from "../../data/commerce/catalogCartItem";
import type { CartItem, ShippingMethod } from "../../data/commerce";
import type { Product } from "../../data/productTypes";
import { productDetailPage } from "../../data/verifiedProductOptions";

export function WishlistOptions({ product, onClose, onAdd }: {
    product: Product; onClose: () => void; onAdd: (item: CartItem) => Promise<void>;
}) {
    const page = productDetailPage(product);
    const colors = page?.colors ?? [];
    const [colorIndex, setColorIndex] = useState(() => Math.max(0, colors.findIndex(color => color.name === page?.defaultColor)));
    const color = colors[colorIndex];
    const sizes = color?.sizes ?? page?.sizes ?? [];
    const [sizeIndex, setSizeIndex] = useState(-1);
    const size = sizes[sizeIndex];
    const [shipping, setShipping] = useState<ShippingMethod>(page?.pickupOnly ? "pickup" : "delivery");
    const [pending, setPending] = useState(false);
    const disabled = pending || (sizes.length > 0 && (!size || size.available === false));
    return <AccountDialog title="상품 옵션 선택" onClose={onClose}>
        <form onSubmit={async event => {
            event.preventDefault();
            if (disabled) return;
            setPending(true);
            const image = color?.gallery?.[0]?.image ?? page?.gallery?.[0]?.image;
            await onAdd(catalogCartItem(product, color?.name, size?.value ?? null, shipping, image));
            onClose();
        }}>
            <strong>{product.name}</strong>
            {colors.length > 0 && <label>컬러<select value={colorIndex} onChange={event => {
                setColorIndex(Number(event.target.value));
                setSizeIndex(-1);
            }}>{colors.map((option, i) => <option key={option.name} value={i}>{option.name}</option>)}</select></label>}
            {sizes.length > 0 && <label>사이즈<select value={sizeIndex} onChange={event => setSizeIndex(Number(event.target.value))}>
                <option value={-1} disabled>사이즈 선택</option>
                {sizes.map((option, i) => <option key={option.value} value={i} disabled={option.available === false}>
                    {option.value}{option.available === false && " (품절)"}
                </option>)}
            </select></label>}
            <label>수령 방법<select value={shipping} onChange={event => setShipping(event.target.value as ShippingMethod)}>
                <option value="delivery">집으로 수령</option><option value="pickup">매장 수령</option>
            </select></label>
            <button type="submit" className="my-account__button my-account__button--dark" disabled={disabled}>장바구니 담기</button>
        </form>
    </AccountDialog>;
}
