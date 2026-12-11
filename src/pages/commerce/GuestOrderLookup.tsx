import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { guestOrdersForPhone } from "../../data/commerce/guestLookup";
import { isContactPhone } from "../../utils/contactPhone";
import "../../styles/pages/GuestOrderLookup.scss";

export function GuestOrderLookup() {
    const navigate = useNavigate();
    const [value, setValue] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [orders, setOrders] = useState<Awaited<ReturnType<typeof guestOrdersForPhone>>>([]);

    async function lookup(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const query = value.trim();
        setOrders([]);
        setMessage("");
        if (/^SP-[A-Z0-9-]+$/i.test(query)) {
            navigate(`/guest-orders/${query.toUpperCase()}`);
            return;
        }
        if (!/^[0-9 ()-]+$/.test(query) || !isContactPhone(query)) {
            setMessage("주문자 전화번호 또는 SP-로 시작하는 주문번호를 확인해 주세요.");
            return;
        }
        setBusy(true);
        try {
            const matches = await guestOrdersForPhone(query);
            if (matches.length === 1) navigate(`/guest-orders/${encodeURIComponent(matches[0].id)}`);
            else if (matches.length) setOrders(matches);
            else setMessage("이 브라우저에서 해당 전화번호로 주문한 내역을 찾지 못했어요. 주문번호로 조회해 주세요.");
        } catch {
            setMessage("전화번호 조회를 이용할 수 없어요. 주문번호로 조회해 주세요.");
        } finally {
            setBusy(false);
        }
    }

    return <section className="guest-lookup" aria-label="비회원 주문 조회">
        <h1>주문 확인 또는 관리</h1>
        <p>주문한 브라우저에서는 전화번호로,<br />다른 기기에서는 주문번호로 조회할 수 있어요.</p>
        <form onSubmit={lookup}>
            <input aria-label="전화번호 또는 주문번호" placeholder="전화번호 또는 주문번호*" required
                autoComplete="off" spellCheck={false} maxLength={80} readOnly={busy} value={value}
                onChange={event => { setValue(event.target.value); setOrders([]); setMessage(""); }} />
            {message && <p role="alert">{message}</p>}
            <button type="submit" disabled={busy}>{busy ? "조회 중…" : "주문조회"}</button>
        </form>
        {orders.length > 0 && <div className="guest-lookup__results" aria-live="polite">
            <h2>조회할 주문을 선택해 주세요 ({orders.length}건)</h2>
            {orders.map(order => <Link key={order.id} to={`/guest-orders/${encodeURIComponent(order.id)}`}>
                <span>{new Date(order.date).toLocaleDateString("ko-KR")}</span>
                <span>주문번호 …{order.id.slice(-8)}</span>
            </Link>)}
        </div>}
        <p>이미 회원이신가요? <Link to="/login" state={{ returnTo: "/mypage?section=orders" }}>로그인</Link></p>
    </section>;
}
