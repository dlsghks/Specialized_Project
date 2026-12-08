import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function AccountDialog({ title, onClose, children, variant }: { title: string; onClose: () => void; children: ReactNode; variant?: string }) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { dialog.current?.showModal(); }, []);
    return <dialog className="my-account-dialog" data-variant={variant} ref={dialog} aria-labelledby="my-account-dialog-title"
        onCancel={(event) => { event.preventDefault(); onClose(); }}>
        <header><h2 id="my-account-dialog-title">{title}</h2><button type="button" aria-label="닫기" onClick={onClose}><X size={20} /></button></header>
        {children}
    </dialog>;
}
