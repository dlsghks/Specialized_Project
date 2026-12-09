import type { RefObject } from "react";
import { Link } from "react-router-dom";

export type BookingStore = { name: string; address: string; id?: string };

export function DealerBookingDialog({ dialog, store }: {
    dialog: RefObject<HTMLDialogElement | null>;
    store: BookingStore | null;
}) {
    const state = { returnTo: "/dealers/reserve", store, resumedBooking: true };
    return <dialog className="dealer-booking-dialog" ref={dialog} aria-labelledby="dealer-booking-title">
        <p className="dealer-booking-dialog__eyebrow">MEMBERS ONLY</p>
        <h2 id="dealer-booking-title">시승 예약은 회원 전용 서비스입니다.</h2>
        <p>로그인하거나 회원가입한 뒤 선택한 매장의 예약을 이어갈 수 있어요.</p>
        {store && <div className="dealer-booking-dialog__store">선택한 매장 <strong>{store.name}</strong></div>}
        <Link className="dealer-finder__action dealer-finder__action--red" to="/login" state={state}>로그인</Link>
        <Link className="dealer-finder__action" to="/signup" state={state}>회원가입</Link>
        <button type="button" className="dealer-booking-dialog__cancel" onClick={() => dialog.current?.close()}>취소</button>
    </dialog>;
}
