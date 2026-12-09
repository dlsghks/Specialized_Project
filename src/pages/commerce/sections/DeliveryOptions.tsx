import { Check, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import type { AccountEntry } from "../../../data/accountActivity";

export function SavedDeliveryAddresses({ entries, selected, onSelect }: {
    entries: AccountEntry[];
    selected: string;
    onSelect: (entry?: AccountEntry) => void;
}) {
    return <div className="order-saved-addresses" role="group" aria-label="배송지 선택">
        {entries.map((entry, index) => <button className="order-button" type="button" key={entry.id} aria-pressed={selected === entry.id} onClick={() => onSelect(entry)}>
            <span><strong>{entry.title}</strong>{index === 0 && <small>기본 배송지</small>}</span>
            <span>{entry.fields?.주소} {entry.fields?.["상세 주소"]}</span>
            {selected === entry.id && <Check size={16} aria-hidden="true" />}
        </button>)}
        <button className="order-button" type="button" aria-pressed={!selected} onClick={() => onSelect()}><Plus size={16} aria-hidden="true" /> 새 배송지 입력</button>
        {entries.length > 0 && <Link className="order-text-button" to="/mypage?section=addresses" target="_blank" rel="noopener">주소록 관리</Link>}
    </div>;
}

export function DeliveryNote({ value, custom, onChange, onCustomChange }: {
    value: string;
    custom: string;
    onChange: (value: string) => void;
    onCustomChange: (value: string) => void;
}) {
    return <>
        <label className="order-field">배송 요청사항 (선택)
            <select value={value} onChange={(event) => onChange(event.target.value)}>
                <option value="">배송 요청사항을 선택해 주세요</option>
                <option>문 앞에 놓아 주세요</option><option>배송 전에 연락해 주세요</option><option>경비실에 맡겨 주세요</option>
                <option value="custom">직접 입력</option>
            </select>
        </label>
        {value === "custom" && <label className="order-field">배송 요청사항 직접 입력
            <input maxLength={100} placeholder="배송 시 요청사항을 입력해 주세요" value={custom} onChange={(event) => onCustomChange(event.target.value)} />
        </label>}
    </>;
}
