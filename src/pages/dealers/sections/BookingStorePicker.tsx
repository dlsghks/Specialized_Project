import { useId, useRef, useState } from "react";
import { formatDealerDistance } from "../../../utils/dealerDistance";

type StoreOption = { id: string; name: string; address: string; distance?: number };

export function BookingStorePicker({ stores, value, onChange }: {
    stores: readonly StoreOption[];
    value: string;
    onChange: (value: string) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const heading = useId();
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState("");
    const normalized = query.trim().toLowerCase().replace(/\s+/g, "");
    const visible = stores.filter(({ name, address }) => `${name}${address}`.toLowerCase().replace(/\s+/g, "").includes(normalized));
    const current = stores.find(({ id }) => id === value);

    return <>
        <div className="test-ride__store-heading">
            <span>{current ? "선택한 시승·피팅 매장" : "예약할 매장을 선택해 주세요."}</span>
            <button type="button" disabled={!stores.length} onClick={() => {
                setSelected(value);
                setQuery("");
                dialog.current?.showModal();
            }}>{current ? "매장 변경" : "매장 선택"} ›</button>
        </div>
        {current && <div className="test-ride__selected-store">
            <strong>{current.name}</strong><small>{current.address}{current.distance !== undefined ? ` · 직선거리 약 ${formatDealerDistance(current.distance)}` : ""}</small>
        </div>}
        <dialog ref={dialog} className="test-ride__dialog test-ride__store-dialog" aria-labelledby={heading}>
            <div className="test-ride__store-heading"><h2 id={heading}>매장 변경</h2><button type="button" onClick={() => dialog.current?.close()}>닫기 ×</button></div>
            <p>선택한 모델과 서비스로 예약할 수 있는 매장이에요.</p>
            <input type="search" aria-label="지역 또는 매장명 검색" placeholder="지역 · 매장명 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
            <p>{normalized ? "검색 결과" : "예약 가능 매장"} {visible.length}곳</p>
            {visible.length ? <ul className="test-ride__available-stores">{visible.map((store) => <li key={store.id}>
                <button type="button" aria-pressed={selected === store.id} onClick={() => setSelected(store.id)}>
                    <strong>{store.name}{store.id === value && <small> · 현재 매장</small>}</strong>
                    <span>{store.address}{store.distance !== undefined ? ` · 직선거리 약 ${formatDealerDistance(store.distance)}` : ""}</span>
                </button>
            </li>)}</ul> : <p role="status">검색 조건에 맞는 매장이 없어요.</p>}
            <p>매장을 바꾸면 날짜와 시간을 다시 선택해야 해요.</p>
            <div className="test-ride__actions">
                <button type="button" onClick={() => dialog.current?.close()}>취소</button>
                <button type="button" className="primary" disabled={!stores.some(({ id }) => id === selected)} onClick={() => {
                    onChange(selected);
                    dialog.current?.close();
                }}>이 매장으로 변경</button>
            </div>
        </dialog>
    </>;
}
