import type { RefObject } from "react";
import { LoaderCircle } from "lucide-react";
import { OrderDialogClose } from "../../../components/commerce/OrderDialogClose";
import { calculateTotals, type OrderRequest } from "../../../data/commerce";
import { won } from "../../../data/products";

export function PaymentConfirmation({ dialog, review, pending, bank, error, cartChanged, onPay }: {
    dialog: RefObject<HTMLDialogElement | null>;
    review: OrderRequest | null;
    pending: boolean;
    bank: string;
    error: string;
    cartChanged: boolean;
    onPay: () => void;
}) {
    const transfer = review?.payment === "계좌이체";
    return <dialog className={transfer && !error && !pending ? "order-dialog order-dialog--payment" : "order-dialog order-dialog--notice"}
        ref={dialog} aria-labelledby="demo-payment-title" onCancel={(event) => { if (pending) event.preventDefault(); }}>
        {pending ? <div className="order-processing" role="status">
            <LoaderCircle size={40} /><h2 id="demo-payment-title">결제를 진행하고 있어요.</h2><p>잠시만 기다려 주세요.</p>
            {review && <strong>{won.format(calculateTotals(review.items, review.coupon, review.points).total)}</strong>}
        </div> : <>
            <OrderDialogClose onClose={() => dialog.current?.close()} />
            <h2 id="demo-payment-title">{error ? "결제를 완료하지 못했어요." : transfer ? "이체 금액 확인" : "가상 결제 확인"}</h2>
            {review && <p className="order-dialog__total">{transfer ? bank : review.payment}<strong>{won.format(calculateTotals(review.items, review.coupon, review.points).total)}</strong></p>}
            {error ? <p className="order-error" role="alert">{error}</p> : <p>승인하면 테스트 주문이 생성됩니다.</p>}
            <div className="order-dialog__actions">
                <button className="order-button" type="button" onClick={() => dialog.current?.close()}>{error ? "주문서로 돌아가기" : "취소"}</button>
                {!cartChanged && <button className="order-button order-button--primary" type="button" onClick={onPay}>{error ? "다시 시도" : "가상 결제 승인"}</button>}
            </div>
        </>}
    </dialog>;
}

export function DemoAddressDialog({ dialog, sample, onSelect }: {
    dialog: RefObject<HTMLDialogElement | null>;
    sample: { postcode: string; address: string };
    onSelect: () => void;
}) {
    return <dialog className="order-dialog" ref={dialog} aria-labelledby="delivery-search-title">
        <OrderDialogClose onClose={() => dialog.current?.close()} />
        <h2 id="delivery-search-title">테스트 주소 검색</h2>
        <button type="button" className="order-button order-address-option" onClick={() => { onSelect(); dialog.current?.close(); }}>{sample.postcode} · {sample.address}</button>
        <form method="dialog" className="order-dialog__actions"><button className="order-button">닫기</button></form>
    </dialog>;
}
