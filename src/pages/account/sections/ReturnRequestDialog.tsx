import { useState, type FormEvent } from "react";
import { AccountDialog } from "../../../components/account/AccountDialog";
import { ConfirmDialog } from "../../../components/account/ConfirmDialog";
import { amountInWon, type CartItem } from "../../../data/commerce";

const reasons = ["단순 변심", "사이즈가 맞지 않음", "상품 불량·파손", "오배송", "기타 (직접 입력)"] as const;
const pickups = ["택배 회수", "매장 방문 반납"] as const;

// 배송 완료 상품의 반품 사유와 회수 방법을 받고, 신청 전에 확인 팝업을 한 번 더 띄운다. 반품 배송비는 사유 확인 후 안내한다
export type ReturnRequest = { reason: string; pickup: string; detail: string };

export function ReturnRequestDialog({ item, onClose, onSubmit }: { item: CartItem; onClose: () => void; onSubmit: (request: ReturnRequest) => void }) {
    const [reason, setReason] = useState<string>(reasons[0]);
    const [pickup, setPickup] = useState<string>(pickups[0]);
    const [detail, setDetail] = useState("");
    const [confirming, setConfirming] = useState(false);
    const amount = item.price * item.quantity;
    const submit = (event: FormEvent) => { event.preventDefault(); setConfirming(true); };

    if (confirming) return <ConfirmDialog title="반품·환불을 신청할까요?" text="신청 후 상품 회수 일정을 안내드려요." confirmLabel="신청하기"
        target={[item.name, ...(item.options ?? []), `수량 ${item.quantity}`].join(" · ")}
        onConfirm={() => onSubmit({ reason, pickup, detail: detail.trim() })} onClose={() => setConfirming(false)} />;

    return <AccountDialog title="반품·환불 신청" onClose={onClose} variant="return">
        <form className="my-account-return" onSubmit={submit}>
            <p className="my-account-return__lead">반품 사유와 회수 방법을 선택해 주세요.</p>
            <div className="my-account-return__product">
                <strong>{item.name}</strong>
                <span>{[...(item.options ?? []), `수량 ${item.quantity}`, amountInWon(amount)].join(" · ")}</span>
            </div>
            <fieldset>
                <legend>반품 사유</legend>
                <div className="my-account-return__options">
                    {reasons.map((value) => <Choice key={value} name="reason" value={value} selected={reason} onSelect={setReason} />)}
                </div>
                <textarea name="detail" aria-label="상세 사유" value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="상세 사유를 입력해 주세요. (선택)" required={reason === reasons[4]} />
            </fieldset>
            <fieldset>
                <legend>회수 방법</legend>
                <div className="my-account-return__options" data-inline>
                    {pickups.map((value) => <Choice key={value} name="pickup" value={value} selected={pickup} onSelect={setPickup} />)}
                </div>
            </fieldset>
            <dl className="my-account-return__summary">
                <div><dt>상품 금액</dt><dd>{amountInWon(amount)}</dd></div>
                <div><dt>반품 배송비</dt><dd>확인 필요</dd></div>
                <div data-total><dt>환불 예정 금액</dt><dd>{amountInWon(amount)}</dd></div>
                <div><dt>환불 수단</dt><dd>결제한 수단으로 환불</dd></div>
            </dl>
            <p className="my-account-return__note">상품 회수와 검수가 끝나면 결제한 수단으로 환불돼요. 반품 배송비는 사유 확인 후 안내드려요.</p>
            <div className="my-account-return__actions">
                <button className="my-account__button" type="button" onClick={onClose}>취소</button>
                <button className="my-account__button my-account__button--dark" type="submit">신청하기</button>
            </div>
        </form>
    </AccountDialog>;
}

function Choice({ name, value, selected, onSelect }: { name: string; value: string; selected: string; onSelect: (value: string) => void }) {
    return <label className="my-account-return__choice">
        <input type="radio" name={name} value={value} checked={selected === value} onChange={() => onSelect(value)} />
        {value}
    </label>;
}
