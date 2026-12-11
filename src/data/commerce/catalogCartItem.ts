import type { CartItem, ShippingMethod } from "../commerce";
import type { Product, ProductSize } from "../productTypes";

export function catalogCartItem(product: Product, color: string | undefined, size: ProductSize | null,
    shipping: ShippingMethod, image?: string, store?: CartItem["pickupLocation"] | null): CartItem {
    if (product.price === null) throw new Error("상품 가격을 확인할 수 없어요.");
    return {
        id: JSON.stringify([product.id, color, size, shipping, shipping === "pickup" ? store?.name : null]),
        productId: product.id, name: product.name, price: product.price, quantity: 1,
        image: image ?? product.image, preferredShipping: shipping,
        ...(shipping === "pickup" && store ? { pickupLocation: store } : {}),
        options: [color ? `색상 ${color}` : "", size === null ? "" : `사이즈 ${size}`].filter(Boolean),
    };
}
