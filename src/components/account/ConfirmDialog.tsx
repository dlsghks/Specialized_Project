import { AccountDialog } from "./AccountDialog";

// 마이페이지 삭제·취소·신청 확인 팝업(440). 삭제·취소처럼 되돌리기 어려운 동작은 빨간 버튼, 확인은 검정 버튼으로 둔다
export function ConfirmDialog({ title, text, target, confirmLabel, danger, onConfirm, onClose }: {
    title: string; text: string; target: string; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
    return <AccountDialog title={title} onClose={onClose} variant="confirm">
        <div className="my-account-confirm">
            <p className="my-account-confirm__lead">{text}</p>
            <p className="my-account-confirm__target">{target}</p>
            <div className="my-account-confirm__actions">
                <button className="my-account__button" type="button" onClick={onClose}>돌아가기</button>
                <button className={`my-account__button my-account__button--${danger ? "danger" : "dark"}`} type="button" onClick={onConfirm}>{confirmLabel}</button>
            </div>
        </div>
    </AccountDialog>;
}
