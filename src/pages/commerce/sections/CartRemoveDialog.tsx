import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { OrderDialogClose } from "../../../components/commerce/OrderDialogClose";

export function CartRemoveDialog({ dialog, count, pending, needsLogin, error, onConfirm, onClose }: {
    dialog: RefObject<HTMLDialogElement | null>;
    count: number;
    pending: boolean;
    needsLogin: boolean;
    error: string;
    onConfirm: (moveToWishlist: boolean) => void;
    onClose: () => void;
}) {
    return <dialog className="order-dialog order-dialog--notice order-dialog--cart-delete" ref={dialog}
        aria-labelledby="order-delete-title" aria-describedby="order-delete-description"
        onClose={onClose} onCancel={(event) => { if (pending) event.preventDefault(); }}>
        <OrderDialogClose disabled={pending} onClose={() => dialog.current?.close()} />
        <h2 id="order-delete-title">상품을 삭제할까요?</h2>
        <p id="order-delete-description">{count > 1 ? "선택한 상품들을" : "이 상품을"} 장바구니에서 삭제하거나 위시리스트로 옮길 수 있어요.</p>
        {needsLogin && <p className="order-delete-feedback" role="status">위시리스트를 이용하려면 <Link to="/login" state={{ returnTo: "/cart" }}>로그인</Link>해 주세요.</p>}
        {error && <p className="order-error order-delete-feedback" role="alert">{error}</p>}
        <div className="order-dialog__actions">
            <button className="order-button" type="button" disabled={pending} onClick={() => onConfirm(true)}>위시리스트로 옮기기</button>
            <button className="order-button order-button--primary" type="button" disabled={pending} onClick={() => onConfirm(false)}>장바구니에서 삭제</button>
        </div>
    </dialog>;
}
