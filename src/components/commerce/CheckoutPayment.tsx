import { OrderDialogClose } from "./OrderDialogClose";
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { getAccountUser, readAccountList, saveAccountEntry, type AccountEntry } from "../../data/accountActivity";
import { cardTypes, demoCardIssuers, demoCardNumber, issuerColors } from "../../data/demoCards";
import type { PaymentMethod } from "../../data/commerce";

const checkoutBanks = ["국민은행", "신한은행", "우리은행", "하나은행", "농협은행", "기업은행", "카카오뱅크", "토스뱅크"];
const options: Array<{ id: PaymentMethod; label: string; guide?: string }> = [
    { id: "신용카드", label: "카드결제", guide: "NHN KCP" },
    { id: "계좌이체", label: "실시간 계좌이체", guide: "계좌이체" },
    { id: "네이버페이", label: "네이버페이" },
];

function PaymentCard({ card, selected, onSelect }: { card: AccountEntry; selected: boolean; onSelect: () => void }) {
    const issuer = card.fields?.["카드 종류"] || card.title;
    const type = card.fields?.["카드 구분"];
    const lastFour = card.fields?.["끝 4자리"]?.slice(-4);
    return <button type="button" className="order-button order-payment__saved" aria-pressed={selected}
        title={card.title} onClick={onSelect}>
        <span className="order-payment__shape" aria-hidden="true" style={{ backgroundColor: issuerColors[issuer] ?? "#555" }} />
        <span>
            <strong>{issuer}</strong>
            <small>{type ? type + " · " : ""}•••• {lastFour}</small>
            <small>일시불</small>
        </span>
    </button>;
}

export function CheckoutPayment({ method, onMethodChange, bank, onBankChange, cardId, onCardChange, validationMessage }: {
    method: PaymentMethod; onMethodChange: (value: PaymentMethod) => void;
    bank: string; onBankChange: (value: string) => void;
    validationMessage: string;
    cardId: string; onCardChange: (value: string) => void;
}) {
    const [uid, setUid] = useState("");
    const [cards, setCards] = useState<AccountEntry[]>([]);
    const [alias, setAlias] = useState("");
    const [cardType, setCardType] = useState<string>(cardTypes[0]);
    const [issuer, setIssuer] = useState("");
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
        const entry: AccountEntry = { id: crypto.randomUUID(), title: alias.trim(), fields: { "별칭": alias.trim(), "카드 종류": issuer, "카드 구분": cardType, "끝 4자리": digits.slice(-4) } };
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
                        <span>{option.label}</span><small>{option.id === "네이버페이"
                            ? <img src="/images/icons/naver-pay.svg" width="64" height="22" alt="" />
                            : option.guide}</small>
                    </label>
                    {method === option.id && method === "신용카드" && <div className="order-payment__cards" data-checkout-field="payment">
                        {cards.map(card => <PaymentCard key={card.id} card={card} selected={cardId === card.id} onSelect={() => onCardChange(card.id)} />)}
                        <button className="order-button" type="button" aria-describedby={validationMessage ? "checkout-payment-error" : undefined} onClick={() => { setAlias(""); setIssuer(""); setCardType(cardTypes[0]); setDigits(""); setVerify(false); setError(""); cardDialog.current?.showModal(); }}><Plus size={16} /> 카드 등록하기</button>
                    </div>}
                    {method === option.id && method === "계좌이체" && <button data-checkout-field="payment" aria-describedby={validationMessage ? "checkout-payment-error" : undefined} className="order-button order-payment__bank" type="button" onClick={() => bankDialog.current?.showModal()}>{bank || "출금 은행 선택"} ›</button>}
                    {method === option.id && validationMessage && <p className="order-field-error" id="checkout-payment-error" role="alert">{validationMessage}</p>}
                </div>)}
            </div>
        </section>
        <dialog className="order-dialog order-dialog--payment" ref={cardDialog} aria-label={verify ? "테스트 카드 등록 확인" : "테스트 카드 등록"}
            onKeyDown={(event) => { if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault(); }}>
            <OrderDialogClose onClose={() => cardDialog.current?.close()} />
            <h2>{verify ? "카드 등록 확인" : "카드 등록"}</h2>
            {verify ? <p>{alias} · {issuer} · {cardType} · 끝 번호 {digits.slice(-4)}를 테스트 결제 수단으로 등록합니다.</p> : <>
                <p>시연용 번호 {demoCardNumber}를 입력해 주세요. 실제 카드 정보는 입력하지 마세요.</p>
                <label className="order-field">카드 별칭<input value={alias} maxLength={24} onChange={(event) => setAlias(event.target.value)} /></label>
                <label className="order-field">카드사<select value={issuer} onChange={(event) => setIssuer(event.target.value)}><option value="">선택</option>{demoCardIssuers.map((name) => <option key={name}>{name}</option>)}</select></label>
                <label className="order-field">카드 구분<select value={cardType} onChange={event => setCardType(event.target.value)}>{cardTypes.map(type => <option key={type}>{type}</option>)}</select></label>
                <label className="order-field">테스트 카드 번호<input value={digits} autoComplete="off" inputMode="numeric" maxLength={19} onChange={(event) => setDigits(event.target.value.replace(/\D/g, "").slice(0, 16))} /></label>
            </>}
            {error && <p className="order-error" role="alert">{error}</p>}
            <div className="order-dialog__actions">
                {verify && <button className="order-button" type="button" onClick={() => setVerify(false)}>이전</button>}
                <button className="order-button order-button--primary" type="button" disabled={!alias.trim() || !issuer || digits !== demoCardNumber}
                    onClick={() => verify ? saveCard() : setVerify(true)}>{verify ? "등록 완료" : "다음"}</button>
            </div>
        </dialog>
        <dialog className="order-dialog order-dialog--payment" ref={bankDialog} aria-label="출금 은행 선택">
            <OrderDialogClose onClose={() => bankDialog.current?.close()} />
            <h2>출금 은행 선택</h2>
            <div className="order-payment__bank-list">{checkoutBanks.map((name) => <button className="order-button" type="button" aria-pressed={bank === name} key={name}
                onClick={() => { onBankChange(name); bankDialog.current?.close(); }}>{name}</button>)}</div>
        </dialog>
    </>;
}
