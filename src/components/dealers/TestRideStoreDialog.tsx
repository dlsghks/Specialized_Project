import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "../../styles/components/TestRideStoreDialog.scss";

export type TestRideStoreOption = { id: string; name: string; address: string; distance?: number; rank?: number };

export const formatStoreDistance = (meters: number) => `${(meters / 1000).toFixed(1)} km`;

const nearbyCount = 3;
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[\s·-]+/g, "");

type Props = {
    open: boolean;
    onClose: () => void;
    /** 거리를 알면 가까운 순으로 정렬된 매장 목록 */
    stores: TestRideStoreOption[];
    currentId: string;
    onConfirm: (id: string) => void;
};

/** 시승·피팅 예약의 매장·일정 선택에서 "매장 변경"을 누르면 열리는 팝업 */
export function TestRideStoreDialog({ open, onClose, stores, currentId, onConfirm }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [query, setQuery] = useState("");
    const [pendingId, setPendingId] = useState(currentId);
    useEffect(() => {
        const node = dialog.current;
        if (open && node && !node.open) { setQuery(""); setPendingId(currentId); node.showModal(); }
        if (!open && node?.open) node.close();
    }, [open, currentId]);

    const term = normalize(query);
    // 정렬 기준(내 위치 또는 대리점 찾기에서 고른 매장)이 있으면 가까운 3곳만 먼저 보여 준다.
    const hasDistance = stores.some(({ rank }) => rank !== undefined && Number.isFinite(rank));
    const matches = term ? stores.filter(({ name, address }) => normalize(name).includes(term) || normalize(address).includes(term)) : stores;
    // 검색 전에는 현재 매장을 맨 위에 두고, 나머지는 가까운 순으로 채운다.
    const current = stores.find(({ id }) => id === currentId);
    const visible = term || !hasDistance ? matches
        : [...(current ? [current] : []), ...matches.filter(({ id }) => id !== currentId)].slice(0, nearbyCount);
    const heading = term ? `검색 결과 ${matches.length}곳` : hasDistance ? `가까운 매장 ${visible.length}곳` : `전체 매장 ${stores.length}곳`;

    return createPortal(
        <dialog ref={dialog} className="store-dialog" aria-labelledby="store-dialog-title" onClose={onClose}
            onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
            {open && <>
                <div className="store-dialog__head">
                    <h2 id="store-dialog-title">{currentId ? "매장 변경" : "매장 선택"}</h2>
                    <button type="button" className="store-dialog__close" onClick={onClose}>
                        닫기<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" /></svg>
                    </button>
                </div>
                <label className="store-dialog__search">
                    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5" /><path d="M13 13l3.3 3.3" /></svg>
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                        placeholder="지역 · 매장명 검색" aria-label="지역 또는 매장명 검색" />
                </label>
                <div className="store-dialog__count">
                    <span>{heading}</span>
                    {hasDistance && <small>가까운 순</small>}
                </div>
                {visible.length ? <ul className="store-dialog__list" data-scroll={visible.length > nearbyCount} aria-label="예약 가능 매장">
                    {visible.map((entry) => <li key={entry.id}>
                        <button type="button" aria-pressed={pendingId === entry.id} onClick={() => setPendingId(entry.id)}>
                            <i aria-hidden="true" />
                            <span>
                                <span className="store-dialog__name">
                                    <strong>{entry.name}</strong>
                                    {entry.id === currentId && <em>현재 매장</em>}
                                </span>
                                <small title={entry.address}>{[entry.distance !== undefined && formatStoreDistance(entry.distance), entry.address].filter(Boolean).join(" · ")}</small>
                            </span>
                        </button>
                    </li>)}
                </ul> : <p className="store-dialog__empty">검색어와 일치하는 매장이 없어요. 지역명이나 매장명으로 다시 검색해 주세요.</p>}
                <p className="store-dialog__note">매장을 바꾸면 선택한 날짜와 시간은 다시 선택해야 해요.</p>
                <div className="store-dialog__actions">
                    <button type="button" onClick={onClose}>취소</button>
                    <button type="button" className="primary" disabled={!pendingId || pendingId === currentId}
                        onClick={() => { onConfirm(pendingId); onClose(); }}>{currentId ? "이 매장으로 변경" : "이 매장으로 선택"}</button>
                </div>
            </>}
        </dialog>,
        document.body,
    );
}
