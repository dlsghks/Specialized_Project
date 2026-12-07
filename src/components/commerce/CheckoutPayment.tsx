import { useEffect, useRef, useState } from "react";
import { CreditCard, Plus, X } from "lucide-react";
import { getAccountUser, readAccountList, saveAccountEntry, type AccountEntry } from "../../data/accountActivity";
import type { PaymentMethod } from "../../data/commerce";

export const checkoutBanks = ["국민은행", "신한은행", "우리은행", "하나은행", "농협은행", "기업은행", "카카오뱅크", "토스뱅크"];
const options: Array<{ id: PaymentMethod; label: string; guide: string }> = [
    { id: "신용카드", label: "카드결제", guide: "NHN KCP" },
    { id: "계좌이체", label: "실시간 계좌이체", guide: "계좌이체" },
    { id: "네이버페이", label: "네이버페이", guide: "N Pay" },
];

export function CheckoutPayment({ method, onMethodChange, bank, onBankChange, cardId, onCardChange }: {
    method: PaymentMethod; onMethodChange: (value: PaymentMethod) => void;
    bank: string; onBankChange: (value: string) => void;
    cardId: string; onCardChange: (value: string) => void;
}) {
    const [uid, setUid] = useState("");
    const [cards, setCards] = useState<AccountEntry[]>([]);
    const [alias, setAlias] = useState("");
    const [digits, setDigits] = useState("");
    const [verify, setVerify] = useState(false);
    const [error, setError] = useState("");
    const cardDialog = useRef<HTMLDialogElement>(null);
    const bankDialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            setUid(user.uid);
            setCards(readAccountList(user.uid, "payments"));
        }).catch(() => {});
        return () => { active = false; };
    }, []);

    const saveCard = () => {
        const entry: AccountEntry = { id: crypto.randomUUID(), title: alias.trim(), fields: { "별칭": alias.trim(), "카드 종류": "테스트 카드", "끝 4자리": digits } };
        try {
            if (uid) saveAccountEntry(uid, "payments", entry);
            setCards((list) => [...list, entry]);
            onCardChange(entry.id);
            cardDialog.current?.close();
        } catch { setError("카드 별칭을 저장하지 못했어요."); }
    };

    return <>
        <section className="order-block order-payment">
            <h2>결제 수단</h2>
            <div className="order-payment__methods">
                {options.map((option) => <div key={option.id}>
                    <label className="order-payment__method">
                        <input type="radio" name="checkout-payment" checked={method === option.id} onChange={() => onMethodChange(option.id)} />
                        <span>{option.label}</span><small>{option.guide}</small>
                    </label>
                    {method === option.id && method === "신용카드" && <div className="order-payment__cards">
                        {cards.map((card) => <button className="order-button" aria-pressed={cardId === card.id} key={card.id} type="button" onClick={() => onCardChange(card.id)}>
                            <CreditCard size={22} /><span>{card.title}<small>•••• {card.fields?.["끝 4자리"]}</small></span>
                        </button>)}
                        <button className="order-button" type="button" onClick={() => { setAlias(""); setDigits(""); setVerify(false); setError(""); cardDialog.current?.showModal(); }}><Plus size={16} /> 카드 등록하기</button>
                    </div>}
                    {method === option.id && method === "계좌이체" && <button className="order-button order-payment__bank" type="button" onClick={() => bankDialog.current?.showModal()}>{bank || "출금 은행 선택"} ›</button>}
                </div>)}
            </div>
        </section>
        <dialog className="order-dialog order-dialog--payment" ref={cardDialog} aria-label={verify ? "테스트 카드 등록 확인" : "테스트 카드 등록"}
            onKeyDown={(event) => { if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault(); }}>
            <button className="order-icon-button order-dialog__close" type="button" aria-label="닫기" onClick={() => cardDialog.current?.close()}><X size={20} /></button>
            <h2>{verify ? "카드 등록 확인" : "카드 등록"}</h2>
            {verify ? <p>{alias} · 끝 번호 {digits}를 테스트 결제 수단으로 등록합니다.</p> : <>
                <p>테스트용 별칭과 끝 4자리만 입력해 주세요.</p>
                <label className="order-field">카드 별칭<input value={alias} maxLength={24} onChange={(event) => setAlias(event.target.value)} /></label>
                <label className="order-field">끝 4자리<input value={digits} inputMode="numeric" maxLength={4} onChange={(event) => setDigits(event.target.value.replace(/\D/g, ""))} /></label>
            </>}
            {error && <p className="order-error" role="alert">{error}</p>}
            <div className="order-dialog__actions">
                {verify && <button className="order-button" type="button" onClick={() => setVerify(false)}>이전</button>}
                <button className="order-button order-button--primary" type="button" disabled={!alias.trim() || digits.length !== 4}
                    onClick={() => verify ? saveCard() : setVerify(true)}>{verify ? "등록 완료" : "다음"}</button>
            </div>
        </dialog>
        <dialog className="order-dialog order-dialog--payment" ref={bankDialog} aria-label="출금 은행 선택">
            <button className="order-icon-button order-dialog__close" type="button" aria-label="닫기" onClick={() => bankDialog.current?.close()}><X size={20} /></button>
            <h2>출금 은행 선택</h2>
            <div className="order-payment__bank-list">{checkoutBanks.map((name) => <button className="order-button" type="button" aria-pressed={bank === name} key={name}
                onClick={() => { onBankChange(name); bankDialog.current?.close(); }}>{name}</button>)}</div>
        </dialog>
    </>;
}
