import type { BookingStore } from "./DealerBookingDialog";

export function DealerMapCard({ store, directions, member, onBook }: {
    store: BookingStore;
    directions: string;
    member: boolean;
    onBook?: (store: BookingStore) => void;
}) {
    return <aside className="dealer-finder__map-card" aria-label="지도에서 선택한 매장">
        <strong>{store.name}</strong>
        {store.address && <p>{store.address}</p>}
        {onBook && !member && <small>시승·피팅 예약은 회원 전용입니다.</small>}
        <div className="dealer-finder__detail-actions">
            <a className="dealer-finder__action" href={directions} target="_blank" rel="noreferrer">길찾기</a>
            {onBook && <button className="dealer-finder__action dealer-finder__action--red" type="button" onClick={() => onBook(store)}>시승·피팅 예약</button>}
        </div>
    </aside>;
}
