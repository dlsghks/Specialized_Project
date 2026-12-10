import type { RefObject } from "react";
import { Link } from "react-router-dom";
import "../../styles/components/DealerBookingDialog.scss";

export type BookingStore = { name: string; address: string; id?: string };

/** 비회원이 시승·피팅 예약을 누르면 띄우는 회원 전용 안내 팝업. 로그인·회원가입 후 선택한 매장의 예약으로 돌아온다. */
export function DealerBookingDialog({ dialog, store }: {
    dialog: RefObject<HTMLDialogElement | null>;
    store: BookingStore | null;
}) {
    const state = { returnTo: "/dealers/reserve", store, resumedBooking: true };
    return <dialog className="dealer-booking-dialog" ref={dialog} aria-labelledby="dealer-booking-title" aria-describedby="dealer-booking-description"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <p className="dealer-booking-dialog__eyebrow">MEMBERS ONLY</p>
        <h2 id="dealer-booking-title">시승 예약은 회원 전용 서비스입니다.</h2>
        <p id="dealer-booking-description" className="dealer-booking-dialog__text">
            시승 예약을 진행하려면 로그인이 필요합니다. 로그인하거나 회원가입 후 원하는 대리점의 시승 일정을 선택해주세요.
        </p>
        {store && <p className="dealer-booking-dialog__store"><span>선택한 매장</span><strong>{store.name}</strong></p>}
        <div className="dealer-booking-dialog__actions">
            <Link className="dealer-booking-dialog__button dealer-booking-dialog__button--primary" to="/login" state={state}>로그인</Link>
            <Link className="dealer-booking-dialog__button" to="/signup" state={state}>회원가입</Link>
        </div>
        <button type="button" className="dealer-booking-dialog__cancel" onClick={() => dialog.current?.close()}>취소</button>
        <p className="dealer-booking-dialog__note">로그인을 마치면 선택한 매장의 예약 화면으로 바로 돌아와요.</p>
    </dialog>;
}
