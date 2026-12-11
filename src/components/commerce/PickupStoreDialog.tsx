import "../../styles/pages/Cart.scss";
import { OrderDialogClose } from "./OrderDialogClose";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin } from "lucide-react";
import { DealerFinder } from "../dealers/DealerFinder";

export type PickupStore = { name: string; address?: string };

export function PickupStoreDialog({ value, onChange, trigger = "order" }: { value: PickupStore | null; onChange: (value: PickupStore) => void; trigger?: "order" | "detail" }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    return <>
        {trigger === "detail" ? <button className="product-fulfillment__find-store" type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>{value ? "매장 변경" : "가까운 매장 찾기"}</button> : <button className="order-pickup" type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
            <MapPin size={20} aria-hidden="true" /><strong>픽업 매장</strong><span>{value?.name || "매장을 선택해 주세요"}{value?.address && <span className="order-pickup__address">{value.address}</span>}</span><small>{value ? "변경" : "선택"} ›</small>
        </button>}
        {createPortal(<dialog className="order-dialog order-dialog--store" ref={dialog} aria-label="수령 매장 찾기" onClose={() => setOpen(false)} onSubmit={(event) => event.stopPropagation()}>
            <OrderDialogClose onClose={() => dialog.current?.close()} />
            {open && <DealerFinder initialStore={value?.name} initialAddress={value?.address} onSelectStore={(name, address) => { onChange({ name, address }); dialog.current?.close(); }} />}
            <div className="order-demo-stores" aria-label="테스트 픽업 매장">
                {["서울 데모 매장", "성남 데모 매장"].map((name) => <button className="order-button" key={name} type="button"
                    onClick={() => { onChange({ name }); dialog.current?.close(); }}>{name} 선택</button>)}
            </div>
        </dialog>, document.body)}
    </>;
}
