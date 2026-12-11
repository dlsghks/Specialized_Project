import { useId, type ReactNode, type RefObject } from "react";
import { Link } from "react-router-dom";
import "../../styles/components/DealerBookingDialog.scss";

export function AccountPrompt({ dialog, state, eyebrow, heading, description, note, children, onGuest }: {
    dialog: RefObject<HTMLDialogElement | null>;
    state: { returnTo: string; [key: string]: unknown };
    eyebrow: string;
    heading: string;
    description: string;
    note: string;
    children?: ReactNode;
    onGuest?: () => void;
}) {
    const id = useId();
    return <dialog className="dealer-booking-dialog" ref={dialog} aria-labelledby={id} aria-describedby={id + "-description"}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <p className="dealer-booking-dialog__eyebrow">{eyebrow}</p>
        <h2 id={id}>{heading}</h2>
        <p id={id + "-description"} className="dealer-booking-dialog__text">{description}</p>
        {children}
        <div className="dealer-booking-dialog__actions">
            <Link className="dealer-booking-dialog__button dealer-booking-dialog__button--primary" to="/login" state={state}>로그인</Link>
            <Link className="dealer-booking-dialog__button" to="/signup" state={state}>회원가입</Link>
            {onGuest && <button className="dealer-booking-dialog__button" type="button" onClick={onGuest}>비회원으로 주문하기</button>}
        </div>
        <button type="button" className="dealer-booking-dialog__cancel" onClick={() => dialog.current?.close()}>취소</button>
        <p className="dealer-booking-dialog__note">{note}</p>
    </dialog>;
}
