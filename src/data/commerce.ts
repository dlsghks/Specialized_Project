import { firebaseConfig } from "../firebase/firebaseConfig";
import { getAccountUser } from "./accountActivity";
import { useMemo, useSyncExternalStore } from "react";
import { gearImage, readLegacyGearCart, type GearItem } from "./commerce/gearCart";
import { heldCouponDiscount, type CouponChoice } from "./commerce/coupons";

export type CartItem = {
    id: string;
    name: string;
    price: number;
    quantity: number;
    image?: string;
    options?: string[];
    pickupOnly?: boolean;
    preferredShipping?: ShippingMethod;
    pickupLocation?: { name: string; address?: string };
    productId?: string;
};

export const shippingMethods = { delivery: "택배 배송", pickup: "매장 픽업" } as const;
export type ShippingMethod = keyof typeof shippingMethods;

// Standard catalog lines also support delivery, including older lines with a pickup-only flag.
export function requiresStorePickup(item: CartItem) {
    return Boolean(item.pickupOnly && !item.productId);
}

export function itemShipping(item: CartItem): ShippingMethod {
    if (requiresStorePickup(item)) return "pickup";
    return item.preferredShipping ?? (item.pickupOnly ? "pickup" : "delivery");
}

// Firestore expects a single shipping value. Pickup metadata requires "pickup";
// the individual lines retain their own methods for mixed orders.
export function preferredOrderShipping(items: readonly CartItem[]): ShippingMethod {
    return items.some(item => itemShipping(item) === "pickup") ? "pickup" : "delivery";
}

export function pickupLocation(items: readonly CartItem[]) {
    const locations = items.flatMap(item => itemShipping(item) === "pickup" && item.pickupLocation ? [item.pickupLocation] : []);
    const first = locations[0];
    return first && locations.every(location => location.name === first.name && location.address === first.address) ? first : null;
}

export const paymentMethods = ["신용카드", "무통장입금", "카카오페이", "네이버페이", "토스페이", "계좌이체"] as const;
export type PaymentMethod = typeof paymentMethods[number];
export const demoCoupon = 10_000;
export const demoPoints = 5_000;
export const maxQuantity = 99;

type Totals = { subtotal: number; discount: number; total: number };
export type OrderStatus = "진행중" | "배송 완료" | "취소" | "반품";
export type Order = {
    status?: OrderStatus;
    id: string;
    ownerId?: string;
    date: string;
    items: CartItem[];
    shipping: ShippingMethod;
    pickupStore?: string;
    pickupAddress?: string;
    pickupFitting?: boolean;
    deliveryNote?: string;
    payment: PaymentMethod;
    totals: Totals;
};

export function isMixedOrder(order: Order) {
    return order.items.some(item => item.preferredShipping && item.preferredShipping !== order.shipping);
}

type Shop = { cart: CartItem[]; orders: Order[] };
type ShopSnapshot = Shop & { loading: boolean; error: boolean; member?: boolean };
export type OrderRequest = {
    id: string;
    items: CartItem[];
    singleItem?: boolean;
    shipping: ShippingMethod;
    pickupStore?: string;
    pickupAddress?: string;
    pickupFitting?: boolean;
    deliveryNote?: string;
    payment: PaymentMethod;
    // true와 "DEMO"는 쿠폰 코드, 나머지는 주문서 보유 쿠폰
    coupon: boolean | CouponChoice;
    points: number;
};

const shopKey = "specialized-shop-v1";
const shopEvent = "specialized-shop-updated";
const gearDemoPrices: Record<string, number> = {
    "S-Works_Carbon_Rib_Cage3.webp": 99_000,
    "S-Works_Torch.webp": 599_000,
    "S-Works_Evade4.webp": 450_000,
    "S-Works_Prevail3.webp": 390_000,
    "S-Works_Ares2.webp": 590_000,
};

export const gearCartId = (image: string) => `gear:${image}`;

export function gearCartItem(gear: GearItem): CartItem {
    return {
        id: gearCartId(gear.image),
        name: gear.name,
        image: gearImage(gear.image),
        price: gearDemoPrices[gear.image] ?? 99_000,
        quantity: 1,
        options: ["테스트 가격"],
    };
}

export function calculateTotals(items: readonly CartItem[], coupon: boolean | CouponChoice = false, points = 0): Totals {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const couponAmount = coupon === true || coupon === "DEMO" ? demoCoupon : heldCouponDiscount(coupon, subtotal);
    const discount = Math.min(subtotal, couponAmount + Math.min(demoPoints, Math.max(0, points)));
    return { subtotal, discount, total: subtotal - discount };
}

export const amountInWon = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

function readStorage() {
    return localStorage.getItem(shopKey) ?? JSON.stringify({
        cart: [...new Map(readLegacyGearCart().map((gear) => [gearCartId(gear.image), gearCartItem(gear)])).values()],
        orders: [],
    });
}

function guestSnapshot() {
    try {
        return readStorage();
    } catch {
        return "{}";
    }
}

export function isCartItem(value: unknown): value is CartItem {
    const item = value as Partial<CartItem> | null;
    return typeof item?.id === "string" &&
        typeof item.name === "string" &&
        typeof item.price === "number" && Number.isSafeInteger(item.price) && item.price >= 0 &&
        typeof item.quantity === "number" && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= maxQuantity &&
        (item.preferredShipping === undefined || item.preferredShipping === "pickup" || item.preferredShipping === "delivery") &&
        (item.options === undefined || Array.isArray(item.options) && item.options.every((option) => typeof option === "string"));
}

function isOrder(value: unknown): value is Order {
    const order = value as Partial<Order> | null;
    return typeof order?.id === "string" && typeof order.date === "string" &&
        Array.isArray(order.items) && order.items.every(isCartItem) &&
        (order.shipping === "delivery" || order.shipping === "pickup") &&
        (order.pickupStore === undefined || typeof order.pickupStore === "string") &&
        (order.pickupAddress === undefined || typeof order.pickupAddress === "string") &&
        (order.pickupFitting === undefined || typeof order.pickupFitting === "boolean") &&
        order.payment !== undefined && paymentMethods.includes(order.payment) &&
        typeof order.totals?.subtotal === "number" && typeof order.totals.discount === "number" && typeof order.totals.total === "number";
}

function parseShop(raw: string): Shop {
    try {
        const state: Partial<Shop> | null = JSON.parse(raw);
        return {
            cart: Array.isArray(state?.cart) ? state.cart.filter(isCartItem) : [],
            orders: Array.isArray(state?.orders) ? state.orders.filter(isOrder) : [],
        };
    } catch {
        return { cart: [], orders: [] };
    }
}

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);
const emptyShop: Shop = { cart: [], orders: [] };
let cloud: ShopSnapshot = { ...emptyShop, loading: true, error: false };
let activeUid: string | null | undefined = configured ? undefined : null;
let stopAccount: (() => void) | undefined;
let authStarted = false;

function changeCloud(next: ShopSnapshot) {
    cloud = next;
    window.dispatchEvent(new Event(shopEvent));
}

// Clear only guest cart lines. Keep previous orders and the separate lookup index.
function clearGuestCart() {
    try {
        const guest = JSON.parse(readStorage());
        localStorage.setItem(shopKey, JSON.stringify({ ...guest, cart: [] }));
        localStorage.removeItem("specialized-gear-cart");
    } catch {
        // Storage may be disabled. Do not interrupt sign-out.
    }
}

function startShopAuth() {
    if (!configured || authStarted) return;
    authStarted = true;
    const authFailed = () => {
        stopAccount?.();
        activeUid = undefined;
        changeCloud({ ...emptyShop, loading: false, error: true });
    };
    void Promise.all([import("../firebase/firebase"), import("firebase/firestore")]).then(([{ auth, db }, fs]) => {
        auth.onAuthStateChanged((user) => {
            stopAccount?.();
            if (!user && activeUid) clearGuestCart();
            activeUid = user?.uid ?? null;
            changeCloud({ ...emptyShop, loading: Boolean(user), error: false });
            if (!user) return;
            const { uid } = user;
            let cartLoaded = false;
            let ordersLoaded = false;
            const legacy = parseShop(guestSnapshot()).orders.filter((order) => order.ownerId === uid);
            const failed = () => {
                if (activeUid === uid) changeCloud({ ...cloud, loading: false, error: true });
            };
            const stopCart = fs.onSnapshot(fs.doc(db, "memberCommerce", uid, "cart", "current"), (snapshot) => {
                if (activeUid !== uid) return;
                const items: unknown = snapshot.data()?.items;
                cartLoaded = true;
                changeCloud({ ...cloud, cart: Array.isArray(items) ? items.filter(isCartItem) : [], loading: !ordersLoaded && !cloud.error });
            }, failed);
            const ordersRef = fs.collection(db, "memberCommerce", uid, "orders");
            const stopOrders = fs.onSnapshot(ordersRef, (snapshot) => {
                if (activeUid !== uid) return;
                const remote = snapshot.docs.map((doc) => doc.data()).filter(isOrder).filter((order) => order.ownerId === uid);
                const orders = [...new Map([...legacy, ...remote].map((order) => [order.id, order])).values()]
                    .sort((a, b) => b.date.localeCompare(a.date));
                ordersLoaded = true;
                changeCloud({ ...cloud, orders, loading: !cartLoaded && !cloud.error });
            }, failed);
            stopAccount = () => { stopCart(); stopOrders(); };
            for (const order of legacy) {
                if (!order.id || order.id.includes("/")) continue;
                const ref = fs.doc(ordersRef, order.id);
                void fs.runTransaction(db, async (transaction) => {
                    if (auth.currentUser?.uid !== uid) return;
                    if (!(await transaction.get(ref)).exists()) transaction.set(ref, order);
                }).catch(() => { /* Keep legacy history available on this browser. */ });
            }
        }, authFailed);
    }).catch(authFailed);
}

function subscribe(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(shopEvent, onChange);
    startShopAuth();
    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(shopEvent, onChange);
    };
}

export function useShop(): ShopSnapshot {
    const member = useSyncExternalStore(subscribe, () => activeUid === null ? null : cloud);
    const guest = useSyncExternalStore(subscribe, guestSnapshot);
    return useMemo(() => {
        if (member) return { ...member, member: Boolean(activeUid) };
        const { cart, orders } = parseShop(guest);
        return { cart, orders: orders.filter((order) => !order.ownerId), loading: false, error: false };
    }, [member, guest]);
}

const guestOrderIdPattern = /^SP-[0-9]{8}-[0-9A-F]{32}$/;

function guestOrderItems(items: CartItem[]): CartItem[] {
    return items.map(({ id, name, price, quantity, image, options, preferredShipping }) => ({
        ...(preferredShipping ? { preferredShipping } : {}),
        id, name, price, quantity,
        ...(typeof image === "string" && /^\/[^/\\\s]/.test(image) ? { image } : {}),
        ...(options ? { options } : {}),
    }));
}

function decodeGuestOrder(data: Record<string, unknown> | undefined, id: string): Order | null {
    if (!data) return null;
    const { date, itemsJson, shipping, pickupStore, pickupAddress, pickupFitting, payment, totals } = data;
    if (typeof itemsJson !== "string") throw new Error("Invalid guest order items");
    const order = { id, date, items: JSON.parse(itemsJson), shipping, pickupStore, pickupAddress, pickupFitting, payment, totals };
    if (!isOrder(order)) throw new Error("Invalid guest order");
    return { ...order, items: guestOrderItems(order.items) };
}

export async function findGuestOrder(id: string): Promise<Order | null> {
    if (!guestOrderIdPattern.test(id)) {
        return parseShop(guestSnapshot()).orders.find((order) => order.id === id && !order.ownerId) ?? null;
    }
    if (!configured) throw new Error("Firestore is not configured");
    const [{ db }, fs] = await Promise.all([import("../firebase/firebase"), import("firebase/firestore")]);
    const snapshot = await fs.getDocFromServer(fs.doc(db, "guestOrders", id));
    return decodeGuestOrder(snapshot.data(), id);
}

async function updateShop(update: (state: Shop) => Shop, orderId?: string, expectedUid?: string): Promise<Shop> {
    const user = configured ? await getAccountUser() : null;
    if (expectedUid && user?.uid !== expectedUid) throw new Error("Account changed");
    if (user) {
        const [{ db, auth }, fs] = await Promise.all([import("../firebase/firebase"), import("firebase/firestore")]);
        const cartRef = fs.doc(db, "memberCommerce", user.uid, "cart", "current");
        const orderRef = orderId ? fs.doc(db, "memberCommerce", user.uid, "orders", orderId) : null;
        return fs.runTransaction(db, async (transaction) => {
            if (auth.currentUser?.uid !== user.uid) throw new Error("Account changed");
            const cartData: unknown = (await transaction.get(cartRef)).data()?.items;
            const orderData: unknown = orderRef ? (await transaction.get(orderRef)).data() : undefined;
            const state: Shop = {
                cart: Array.isArray(cartData) ? cartData.filter(isCartItem) : [],
                orders: isOrder(orderData) ? [orderData] : [],
            };
            const next = update(state);
            if (next === state) return next;
            transaction.set(cartRef, { items: JSON.parse(JSON.stringify(next.cart)) });
            if (orderRef && next.orders[0]) {
                const order = { ...next.orders[0], ownerId: user.uid };
                transaction.set(orderRef, JSON.parse(JSON.stringify(order)));
                return { ...next, orders: [order] };
            }
            return next;
        });
    }
    const save = async () => {
        if (orderId) {
            if (!configured || !guestOrderIdPattern.test(orderId)) throw new Error("Guest order storage is unavailable");
            const [{ db }, fs] = await Promise.all([import("../firebase/firebase"), import("firebase/firestore")]);
            const ref = fs.doc(db, "guestOrders", orderId);
            const result = await fs.runTransaction(db, async (transaction) => {
                const existing = decodeGuestOrder((await transaction.get(ref)).data(), orderId);
                const current = parseShop(readStorage());
                if (existing) return { order: existing, current, cart: null };

                const next = update(current);
                const { date, items, shipping, pickupStore, pickupAddress, pickupFitting, payment, totals } = next.orders[0];
                const data = {
                    date, shipping, payment, totals,
                    ...(pickupStore ? { pickupStore } : {}),
                    ...(pickupAddress ? { pickupAddress } : {}),
                    ...(pickupFitting ? { pickupFitting } : {}),
                    itemsJson: JSON.stringify(guestOrderItems(items)),
                };
                const order = decodeGuestOrder(data, orderId);
                if (!order) throw new Error("Invalid guest order");
                transaction.set(ref, data);
                return { order, current, cart: next.cart };
            });
            if (result.cart) {
                try {
                    localStorage.setItem(shopKey, JSON.stringify({ ...result.current, cart: result.cart }));
                    window.dispatchEvent(new Event(shopEvent));
                } catch { /* The order is already confirmed by Firestore. */ }
            }
            return { cart: result.cart ?? result.current.cart, orders: [result.order] };
        }

        const state = parseShop(readStorage());
        const next = update(state);
        if (next !== state) {
            localStorage.setItem(shopKey, JSON.stringify(next));
            window.dispatchEvent(new Event(shopEvent));
        }
        return next;
    };
    return navigator.locks ? navigator.locks.request(shopKey, save) : Promise.resolve().then(save);
}

// Only an explicit sign-in from the cart prompt carries the selected guest lines.
export async function resumeGuestOrder(uid: string, selectedIds: string[]) {
    const ids = new Set(selectedIds);
    const lines = parseShop(readStorage()).cart.filter(item => ids.has(item.id));
    if (!lines.length || lines.length !== ids.size) throw new Error("Cart changed");
    let combined = false;
    await updateShop(state => {
        const cart = [...state.cart];
        combined = false;
        for (const item of lines) {
            const index = cart.findIndex(line => line.id === item.id);
            if (index < 0) cart.push(item);
            else {
                combined = true;
                const quantity = cart[index].quantity + item.quantity;
                if (quantity > maxQuantity) throw new Error("Quantity limit exceeded");
                cart[index] = { ...cart[index], quantity };
            }
        }
        return { ...state, cart };
    }, undefined, uid);
    const guest = parseShop(readStorage());
    guest.cart = guest.cart.filter(item => !lines.some(line => line.id === item.id && line.quantity === item.quantity));
    localStorage.setItem(shopKey, JSON.stringify(guest));
    window.dispatchEvent(new Event(shopEvent));
    return combined;
}

export function addCartItem(item: CartItem, once = false, expectedUid?: string) {
    return updateShop((state) => {
        const existing = state.cart.find(({ id }) => id === item.id);
        const preferredShipping = item.preferredShipping ?? existing?.preferredShipping;
        if (once && existing && preferredShipping === existing.preferredShipping) return state;
        const cart = existing ? state.cart.map((line) => line.id !== item.id ? line : {
            ...line,
            ...(preferredShipping ? { preferredShipping } : {}),
            quantity: once ? line.quantity : Math.min(maxQuantity, line.quantity + item.quantity),
        }) : [...state.cart, item];
        return { ...state, cart };
    }, undefined, expectedUid);
}

export function replaceCartItem(previousId: string, item: CartItem) {
    return updateShop((state) => {
        const previous = state.cart.find(({ id }) => id === previousId);
        if (!previous) throw new CartChangedError("장바구니에서 기존 구성을 찾을 수 없어요.");
        const existing = state.cart.find(({ id }) => id === item.id && id !== previousId);
        const quantity = previous.quantity + (existing?.quantity ?? 0);
        if (quantity > maxQuantity) throw new CartChangedError("같은 구성의 최대 주문 수량을 넘었어요.");
        return { ...state, cart: state.cart.flatMap((line) => line.id === previousId
            ? [{ ...item, quantity }] : line === existing ? [] : [line]) };
    });
}

export function changeCartQuantity(id: string, delta: number) {
    return updateShop((state) => ({
        ...state,
        cart: state.cart.map((item) => item.id === id
            ? { ...item, quantity: Math.max(1, Math.min(maxQuantity, item.quantity + delta)) }
            : item),
    }));
}

export function removeCartItems(ids: readonly string[]) {
    return updateShop((state) => ({ ...state, cart: state.cart.filter(({ id }) => !ids.includes(id)) }));
}

export function createOrderId() {
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).replaceAll("-", "");
    return `SP-${day}-${crypto.randomUUID().replaceAll("-", "").toUpperCase()}`;
}

export class CartChangedError extends Error {}

export async function confirmDemoOrder(request: OrderRequest): Promise<Order> {
    const state = await updateShop((current) => {
        if (current.orders.some(({ id }) => id === request.id)) return current;

        const ids = new Set(request.items.map(({ id }) => id));
        const selected = current.cart.filter(({ id }) => ids.has(id));
        const items = request.singleItem
            ? selected.map((item) => ({ ...item, quantity: 1 }))
            : selected;
        const reviewed = new Map(request.items.map((item) => [item.id, item]));
        if (!items.length || items.length !== request.items.length ||
            items.some(item => {
                const prior = reviewed.get(item.id);
                return !prior || item.quantity !== prior.quantity || item.price !== prior.price || itemShipping(item) !== itemShipping(prior);
            }) ||
            (request.shipping === "delivery" && items.some(requiresStorePickup))) {
            throw new CartChangedError("장바구니 내용이 바뀌었어요. 주문 상품을 다시 확인해 주세요.");
        }

        const order: Order = {
            id: request.id,
            date: new Date().toISOString(),
            items: items.map(item => ({
                ...item, preferredShipping: itemShipping(item),
                ...(itemShipping(item) === "pickup" && request.pickupStore
                    ? { pickupLocation: { name: request.pickupStore, address: request.pickupAddress } } : {}),
            })),
            shipping: request.shipping,
            ...(request.shipping === "pickup" && request.pickupStore ? {
                pickupStore: request.pickupStore,
                ...(request.pickupAddress ? { pickupAddress: request.pickupAddress } : {}),
                ...(request.pickupFitting ? { pickupFitting: true } : {}),
            } : {}),
            ...(items.some(item => itemShipping(item) === "delivery") && request.deliveryNote ? { deliveryNote: request.deliveryNote } : {}),
            payment: request.payment,
            totals: calculateTotals(items, request.coupon, request.points),
        };
        const cart = current.cart.flatMap((item) => {
            if (!ids.has(item.id)) return [item];
            if (request.singleItem && item.quantity > 1) {
                return [{ ...item, quantity: item.quantity - 1 }];
            }
            return [];
        });
        return { cart, orders: [order, ...current.orders] };
    }, request.id);
    return state.orders.find(({ id }) => id === request.id)!;
}
