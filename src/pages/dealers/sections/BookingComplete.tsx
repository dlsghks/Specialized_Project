import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function BookingComplete({ id, summary }: { id: string; summary: ReactNode }) {
    return <section className="test-ride__complete" aria-labelledby="reservation-complete-title">
        <b aria-hidden="true">✓</b>
        <h2 id="reservation-complete-title">시승 · 피팅 예약이 완료되었어요</h2>
        <p>시연용 예약 내역은 마이페이지에서 확인할 수 있어요.</p>
        <p>예약번호 <strong>{id}</strong></p>
        {summary}
        <div className="test-ride__actions">
            <Link to="/dealers">대리점 찾기로 돌아가기</Link>
            <Link className="primary" to="/mypage?section=reservations">예약 내역 보기</Link>
        </div>
    </section>;
}
