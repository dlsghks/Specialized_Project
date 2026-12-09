import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import type { AccountEntry } from "../../../data/accountActivity";
import { Empty, Photo } from "./SectionUI";
import { shortDate } from "./sectionNavigation";
import type { ConfirmRemove, RenderTabs, RenderPage } from "./sectionTypes";

export function ReservationsSection({ bookings, bookingsLoading, bookingsError, filter, tabs, paged, confirmRemove }: {
    bookings: AccountEntry[]; bookingsLoading: boolean; bookingsError: boolean;
    filter: string; tabs: RenderTabs; paged: RenderPage; confirmRemove: ConfirmRemove;
}) {
    const rows = filter === "전체" ? bookings : bookings.filter(({ status }) => status === filter);
    return <>{tabs(["전체", "예정", "방문완료", "취소"])}
        {bookingsError && <p role="alert">시승 예약 내역을 불러오지 못했어요.</p>}
        {rows.length ? paged(rows, 4, "예약 내역 페이지", (pageRows) => <div className="my-account__rows">{pageRows.map((entry) => <article className="my-account__order my-account__booking" key={entry.id}>
            <header className="my-account__booking-header">
                <CalendarDays size={20} aria-hidden="true" />
                <div><strong>{entry.fields?.매장 || "시승·피팅 예약"}</strong><p>{shortDate(entry.date)} {entry.fields?.시간}</p></div>
            </header>
            <div className="my-account__row">
                <span className="my-account__status">{entry.status === "예정" ? "예약완료" : entry.status}</span>
                <Photo image={entry.image} title={entry.title} />
                <div className="my-account__order-info"><h3>{entry.title}</h3><p>{entry.details}</p>{entry.id.startsWith("TR-") && <p>예약번호 {entry.id}</p>}</div>
                <div className="my-account__order-actions">
                    {entry.status === "예정" && <button className="my-account__button my-account__button--outline" type="button" onClick={() => confirmRemove("bookings", entry)}>예약 취소</button>}
                    {entry.status === "방문완료" && <Link className="my-account__button my-account__button--danger" to="/community/store-reviews/write">리뷰 쓰기</Link>}
                </div>
            </div>
        </article>)}</div>) : bookingsLoading ? <p role="status">예약 내역을 불러오는 중…</p> : <Empty message="해당 조건의 시승·피팅 예약이 없어요." to="/dealers" label="예약하러 가기" />}</>;
}
