import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PickupStore } from "./PickupStoreDialog";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { addCartItem, gearCartId, requiresStorePickup, useShop, type CartItem } from "../../data/commerce";
import { products, won } from "../../data/products";
import { ProductThumbnail } from "../products/ProductThumbnail";
import "../../styles/components/CartAddedDrawer.scss";

const cage = products.find(({ id }) => id === "s-works-carbon-rib-cage-3");
const helmet = products.find(({ id }) => id === "evade-4");

export function CartAddedDrawer({ item, isBike, store, onClose }: { item: CartItem; isBike: boolean; store?: PickupStore | null; onClose: () => void }) {
    const drawer = useRef<HTMLDialogElement>(null);
    const inFlight = useRef(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);
    const { cart } = useShop();
    const recommendation = item.productId === cage?.id ? helmet : cage;
    const gear = recommendation?.price != null ? recommendation : null;
    const gearInCart = gear && cart.some((line) => line.productId === gear.id || line.id === gear.id ||
        (gear.image && line.id === gearCartId(gear.image.split("/").at(-1) ?? "")));

    useLayoutEffect(() => {
        const dialog = drawer.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    const addGear = async () => {
        if (!gear || gear.price === null || gearInCart || inFlight.current) return;
        inFlight.current = true;
        setPending(true);
        setError(false);
        try {
            await addCartItem({ id: JSON.stringify([gear.id, null, null]), productId: gear.id,
                name: gear.name, price: gear.price, quantity: 1, image: gear.image }, true);
        } catch {
            setError(true);
        } finally {
            inFlight.current = false;
            setPending(false);
        }
    };

    return createPortal(<dialog ref={drawer} className="cart-added-drawer" aria-labelledby="cart-added-title" onClose={onClose}
        onClick={(event) => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        <div className="cart-added-drawer__content">
            <button className="cart-added-drawer__close" type="button" aria-label="닫기" onClick={() => drawer.current?.close()}><X size={24} /></button>
            <h2 id="cart-added-title">장바구니에 담았어요</h2>
            <div className="cart-added-drawer__item">
                <div className="cart-added-drawer__photo">{item.image && <ProductThumbnail src={item.image} />}</div>
                <div>
                    <h3>{item.name}</h3>
                    {!!item.options?.length && <p>{item.options.map((option) => option.replace(/^색상 /, "")).join(" · ")}</p>}
                    <p>{(requiresStorePickup(item) || item.preferredShipping === "pickup") && "매장 수령 · "}{item.preferredShipping === "delivery" && "집으로 수령 · "}수량 {item.quantity}</p>
                    <strong>{won.format(item.price * item.quantity)}</strong>
                </div>
            </div>
            <Link className="cart-added-drawer__cart" to="/cart" state={{ store }} onClick={() => drawer.current?.close()}>장바구니 보기</Link>
            {gear && gear.price !== null && <section className="cart-added-drawer__recommendations" aria-labelledby="cart-added-recommendations">
                <h3 id="cart-added-recommendations">{isBike ? "이 자전거와 함께 쓰는 용품" : "함께 쓰는 추천 용품"}</h3>
                <div className="cart-added-drawer__gear">
                    <Link className="cart-added-drawer__photo" to={`/products/${gear.id}`} aria-label={gear.name} onClick={() => drawer.current?.close()}>
                        {gear.image && <ProductThumbnail src={gear.image} />}
                    </Link>
                    <div>
                        <Link to={`/products/${gear.id}`} onClick={() => drawer.current?.close()}><strong>{gear.name}</strong></Link>
                        <p>{gear === cage ? "프레임 장착용 물통 케이지" : gear.category}</p>
                        <span>{won.format(gear.price)}</span>
                    </div>
                    <button className="cart-added-drawer__add" type="button" disabled={pending || Boolean(gearInCart)} onClick={() => { void addGear(); }}>
                        {gearInCart ? "담았어요" : pending ? "담는 중" : "담기"}
                    </button>
                </div>
                <p className="cart-added-drawer__feedback" role="status">{error ? "추천 용품을 담지 못했어요. 다시 시도해 주세요." : ""}</p>
            </section>}
            <button className="cart-added-drawer__continue" type="button" onClick={() => drawer.current?.close()}>쇼핑 계속하기</button>
        </div>
    </dialog>, document.body);
}
