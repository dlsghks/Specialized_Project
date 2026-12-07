import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin, X } from "lucide-react";
import { DealerFinder } from "../../pages/Dealers";

export function PickupStoreDialog({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    return <>
        <button className="order-pickup" type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
            <MapPin size={20} aria-hidden="true" /><strong>픽업 매장</strong><span>{value || "매장을 선택해 주세요"}</span><small>변경 ›</small>
        </button>
        {createPortal(<dialog className="order-dialog order-dialog--store" ref={dialog} aria-label="수령 매장 찾기" onClose={() => setOpen(false)} onSubmit={(event) => event.stopPropagation()}>
            <button type="button" className="order-icon-button order-dialog__close" aria-label="닫기" onClick={() => dialog.current?.close()}><X size={20} /></button>
            {open && <DealerFinder onSelectStore={(name) => { onChange(name); dialog.current?.close(); }} />}
            <div className="order-demo-stores" aria-label="테스트 픽업 매장">
                {["서울 데모 매장", "성남 데모 매장"].map((name) => <button className="order-button" key={name} type="button"
                    onClick={() => { onChange(name); dialog.current?.close(); }}>{name} 선택</button>)}
            </div>
        </dialog>, document.body)}
    </>;
}
