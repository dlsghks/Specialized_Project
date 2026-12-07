import { X } from "lucide-react";

export function OrderDialogClose({ onClose, disabled }: { onClose: () => void; disabled?: boolean }) {
    return (
        <button className="order-icon-button order-dialog__close" type="button" aria-label="닫기" disabled={disabled} onClick={onClose}>
            <X size={20} />
        </button>
    );
}
