import { demoCardIssuers, demoCardNumber } from "../../data/demoCards";
import { saveAccountBooking, useAccountBookings } from "../../data/accountBookings";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { Pagination } from "../../components/ui/Pagination";
import { BrowseLink } from "../../components/ui/BrowseLink";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { ArrowLeft, ArrowRight, CalendarDays, Camera, ChevronRight, CircleCheck, Pencil, UserRound, X } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { PhoneInput } from "../../components/forms/PhoneInput";
import { formatContactPhone } from "../../utils/contactPhone";
import { AccountDialog } from "../../components/account/AccountDialog";
import { accountFields, accountSections } from "../../data/accountSections";
import { clearAccountLists, readAccountList, saveAccountEntry, writeAccountList, type AccountEntry, type AccountList } from "../../data/accountActivity";
import { addCartItem, amountInWon, useShop } from "../../data/commerce";
import { ProductThumbnail } from "../../components/products/ProductThumbnail";
import { orderBikePhotoFraming } from "../../data/orderBikePhotoFraming";
import { orderStatusLabels } from "../../data/orderHistory";
import { bikes, products, formatProductPrice } from "../../data/products";
import { productDetailPage } from "../../data/verifiedProductOptions";
import { getRiderReviews, riderReviewImage, riderReviewPath, removeRiderReview } from "../../data/riderReviews";
import { getStoreReviews, storeReviewPath, removeStoreReview } from "../../data/storeReviews";
import { ownReviewComments, removeOwnComment } from "../../data/accountComments";
import "../../styles/pages/MyPage.scss";

const path = (section?: string) => section && section !== "home" ? `/mypage?section=${section}` : "/mypage";
const allSections = accountSections.flatMap(({ links }) => [...links]);
const sortItems = <T extends {date?: string}>(items: readonly T[], oldest: boolean) =>
    [...items].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") * (oldest ? 1 : -1));
const shortDate = (value?: string) => value?.slice(0, 10).replaceAll("-", ".") ?? "";

type Action = { title: string; label?: string; text: string; run: () => void | Promise<void>; danger?: boolean };
type Editor = { title: string; list: AccountList; fields: readonly string[]; entry?: AccountEntry; fixedId?: string };

function Empty({ message, to, label }: { message: string; to?: string; label?: string }) {
    return <div className="my-account__empty"><p>{message}</p>{to && <Link className="my-account__button" to={to}>{label} <ArrowRight size={14} /></Link>}</div>;
}

function Photo({ image, title }: { image?: string; title: string }) {
    return <div className="my-account__photo">{image ? <img src={image} alt={title} loading="lazy" /> : <UserRound size={24} aria-hidden="true" />}</div>;
}

function OrderBikePhoto({ image, title }: { image?: string; title: string }) {
    const base = import.meta.env.BASE_URL;
    const framing = image?.startsWith(base) ? orderBikePhotoFraming[image.slice(base.length)] : undefined;
    if (!image) return <Photo title={title} />;
    if (!framing) return <div className="my-account__photo"><ProductThumbnail src={image} alt={title} /></div>;

    const [width, left, top, right, bottom] = framing;
    const scale = 84 / Math.max(right - left, bottom - top);
    return <div className="my-account__photo my-account__photo--framed">
        <img src={image} alt={title} loading="lazy" style={{
            width: width * scale + "%",
            left: 50 - (left + right) * scale / 2 + "%",
            top: 50 - (top + bottom) * scale / 2 + "%",
        }} />
    </div>;
}


export function MyPage() {
    const [user, setUser] = useState<User | null>();
    const [error, setError] = useState("");
    const navigate = useNavigate();
    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        const unavailable = () => { if (active) setError("계정 정보를 불러오지 못했어요."); };
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) unsubscribe = auth.onAuthStateChanged(setUser, unavailable);
        }).catch(unavailable);
        return () => { active = false; unsubscribe?.(); };
    }, []);
    if (user === null) return <Navigate to="/login" replace />;
    if (!user) return <p className="my-account__loading" role={error ? "alert" : "status"}>{error || "계정 확인 중…"}</p>;
    return <AccountHome key={user.uid} user={user} onWithdraw={() => navigate("/mypage/withdrawn", { replace: true })} />;
}

export function AccountWithdrawn() {
    return <section className="my-account__loading my-account__withdrawn"><CircleCheck size={36} aria-hidden="true" /><h1>회원 탈퇴가 완료되었어요</h1><p>그동안 스페셜라이즈드를 이용해 주셔서 감사합니다.</p><Link className="my-account__button my-account__button--dark" to="/">메인으로 돌아가기</Link></section>;
}

function AccountHome({ user, onWithdraw }: { user: User; onWithdraw: () => void }) {
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const { orders, loading: ordersLoading, error: ordersError } = useShop();
    const uid = user.uid;
    const current = params.get("section") ?? "home";
    const heading = current === "recent" ? "최근 본 상품" : allSections.find(([id]) => id === current)?.[1] ?? "마이페이지";
    const filter = params.get("filter") ?? "전체";
    const [revision, setRevision] = useState(0);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [profileFormVersion, setProfileFormVersion] = useState(0);
    const [editor, setEditor] = useState<Editor>();
    const [action, setAction] = useState<Action>();
    const [avatarOpen, setAvatarOpen] = useState(false);
    const [withdrawOpen, setWithdrawOpen] = useState(false);
    const [consent, setConsent] = useState(false);
    const [pending, setPending] = useState(false);
    const oldest = params.get("sort") === "oldest";

    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(""), 3200);
        return () => window.clearTimeout(timer);
    }, [notice, revision]);

    const list = (name: AccountList) => readAccountList(uid, name);
    const profile = list("profile")[0];
    const displayName = profile?.fields?.이름 || user.displayName || user.email?.split("@")[0] || "라이더";
    const { bookings, loading: bookingsLoading, error: bookingsError } = useAccountBookings(uid);
    const recent = list("recent");
    const builds = list("builds");
    const wish = list("wishlist");
    const finder = list("finder")[0];
    const hiddenOrders = new Set(list("hidden-orders").map(({ id }) => id));
    const visibleOrders = orders.filter(({ id, ownerId }) => ownerId === uid && !hiddenOrders.has(id));
    const report = (message: string) => { setError(""); setNotice(message); setRevision((n) => n + 1); };
    const remove = (name: AccountList, entry: AccountEntry) => {
        writeAccountList(uid, name, list(name).filter(({ id }) => id !== entry.id));
        report("삭제했어요.");
    };
    const confirmRemove = (name: AccountList, entry: AccountEntry) => setAction({
        title: name === "bookings" ? "예약을 취소할까요?" : "이 항목을 삭제할까요?",
        label: name === "bookings" ? "예약 취소" : "삭제",
        text: entry.title,
        danger: true,
        run: async () => {
            if (name === "bookings") {
                await saveAccountBooking(uid, { ...entry, status: "취소" });
                report("예약을 취소했어요.");
            } else remove(name, entry);
        },
    });

    function updateParam(key: string, value: string) {
        setParams((previous) => {
            const next = new URLSearchParams(previous);
            next.set(key, value);
            if (key === "filter" || key === "sort") next.delete("page");
            return next;
        }, { preventScrollReset: true, replace: true });
    }

    function paged<T>(entries: readonly T[], pageSize: number, label: string, render: (pageEntries: T[]) => ReactNode) {
        const pageCount = Math.ceil(entries.length / pageSize);
        const requestedPage = Number(params.get("page"));
        const page = Math.min(pageCount || 1, Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
        return <>
            {render(entries.slice((page - 1) * pageSize, page * pageSize))}
            {pageCount > 1 && <Pagination className="my-account__pagination" label={label} page={page} pageCount={pageCount}
                controls="both" onPageChange={(value) => updateParam("page", String(value))} />}
        </>;
    }

    function tabs(values: readonly string[], selected = filter) {
        return <div className="my-account__tabs" aria-label="목록 필터">
            {values.map((label) => <button key={label} type="button" aria-pressed={selected === label}
                onClick={() => updateParam("filter", label)}>{label}</button>)}
        </div>;
    }

    const sortControl = <label className="my-account__sort">정렬 <select value={oldest ? "oldest" : "newest"}
        onChange={(event) => updateParam("sort", event.target.value)}><option value="newest">최신순</option><option value="oldest">오래된순</option></select></label>;

    function edit(title: string, collection: AccountList, fields: readonly string[], entry?: AccountEntry, fixedId?: string) {
        setError("");
        setEditor({ title, list: collection, fields, entry, fixedId });
    }

    async function submitEditor(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editor || pending) return;
        const form = new FormData(event.currentTarget);
        const fields = Object.fromEntries(editor.fields.map((field) => [field, field === "연락처" ? formatContactPhone(String(form.get(field) ?? "")) : String(form.get(field) ?? "").trim()]));
        if (editor.list === "payments") {
            const digits = fields["테스트 카드 번호"].replace(/\D/g, "");
            if (digits !== demoCardNumber || !demoCardIssuers.includes(fields["카드 종류"])) {
                setError("카드사를 선택하고 안내된 시연용 번호를 입력해 주세요.");
                return;
            }
            fields["끝 4자리"] = digits.slice(-4);
            delete fields["테스트 카드 번호"];
        }
        if (!fields[editor.fields[0]]) { setError("첫 번째 항목을 입력해 주세요."); return; }
        setPending(true);
        setError("");
        try {
            const entry = {
                ...editor.entry, id: editor.entry?.id ?? editor.fixedId ?? crypto.randomUUID(),
                title: fields[editor.fields[0]], fields, date: editor.entry?.date ?? new Date().toISOString(),
            };
            if (editor.list === "addresses" || editor.list === "payments") {
                const entries = list(editor.list);
                writeAccountList(uid, editor.list, editor.entry ? entries.map((existing) => existing.id === entry.id ? entry : existing) : [...entries, entry]);
            } else {
                saveAccountEntry(uid, editor.list, entry);
            }
            setEditor(undefined);
            report("저장했어요.");
        } catch { setError("저장하지 못했어요. 다시 시도해 주세요."); }
        finally { setPending(false); }
    }

    async function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const form = new FormData(event.currentTarget);
        const fields = { ...profile?.fields };
        for (const field of [...accountFields.profile, ...accountFields.ridingStyle]) {
            fields[field] = String(form.get(field) ?? "").trim();
        }
        if (!fields.이름) { setError("이름을 입력해 주세요."); return; }
        fields.연락처 = formatContactPhone(fields.연락처);
        fields.소식수신 = form.has("updates") ? "동의" : "";
        setPending(true);
        setError("");
        try {
            const { updateProfile } = await import("firebase/auth");
            await updateProfile(user, { displayName: fields.이름 });
            saveAccountEntry(uid, "profile", { ...profile, id: "profile", title: fields.이름, fields });
            report("프로필을 저장했어요.");
        } catch { setError("프로필을 저장하지 못했어요. 다시 시도해 주세요."); }
        finally { setPending(false); }
    }

    function profilePage() {
        function input(field: string) {
            const value = field === "이름" ? displayName : profile?.fields?.[field];
            return <label key={field}>{field === "연락처" ? "휴대폰번호" : field}
                {field === "연락처" ? <PhoneInput name={field} defaultValue={value} autoComplete="tel" placeholder="010-0000-0000" /> :
                    <input name={field} type={field === "생년월일" ? "date" : "text"} defaultValue={value} maxLength={120} required={field === "이름"} />}
            </label>;
        }

        return <>
            <form key={profileFormVersion} className="my-account__profile" onSubmit={(event) => void saveProfile(event)}>
                <section className="my-account__profile-panel">
                    <div><h2>기본 정보</h2><p>주문과 배송 안내에 사용하는 정보예요.</p></div>
                    <div className="my-account__profile-fields">
                        {accountFields.profile.slice(0, 2).map(input)}
                        <label>이메일<input type="email" value={user.email ?? ""} readOnly /></label>
                        {accountFields.profile.slice(2).map(input)}
                        <label className="my-account__profile-check"><input name="updates" type="checkbox" defaultChecked={profile?.fields?.소식수신 === "동의"} /> 스페셜라이즈드의 소식과 제품 정보를 받겠습니다.</label>
                    </div>
                </section>
                <section className="my-account__profile-panel">
                    <div><h2>라이딩 스타일</h2><p>나에게 맞는 제품을 고를 때 참고할 수 있어요.</p></div>
                    <div className="my-account__profile-fields">{accountFields.ridingStyle.map(input)}</div>
                </section>
                <div className="my-account__profile-actions">
                    <button type="button" className="my-account__button" disabled={pending} onClick={() => { setProfileFormVersion((version) => version + 1); setError(""); }}>취소</button>
                    <button type="submit" className="my-account__button my-account__button--dark" disabled={pending}>변경사항 저장</button>
                </div>
            </form>
            <section className="my-account__withdraw-entry">
                <div><h2>회원 탈퇴</h2><p>탈퇴하면 이 계정으로 더 이상 로그인할 수 없어요.</p></div>
                <button className="my-account__button my-account__button--outline" type="button" onClick={() => { setConsent(false); setError(""); setWithdrawOpen(true); }}>회원 탈퇴</button>
            </section>
        </>;
    }

    async function addEntry(entry: AccountEntry) {
        try {
            if (entry.cartItem) await addCartItem(entry.cartItem);
            else {
                const product = products.find(({ id }) => id === entry.productId);
                if (!product || product.price == null) return;
                const page = productDetailPage(product);
                if (page?.officialPriceReference || page?.sizes?.length || page?.colors?.length) {
                    navigate(`/products/${product.id}`);
                    return;
                }
                await addCartItem({ id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1, productId: product.id, pickupOnly: page?.pickupOnly });
            }
            report("장바구니에 담았어요.");
        } catch { setError("장바구니에 담지 못했어요."); }
    }

    function photoGrid(entries: AccountEntry[], controls?: (entry: AccountEntry) => ReactNode) {
        return <div className="my-account__cards">{entries.map((entry) => {
            const product = products.find(({ id }) => id === entry.productId);
            return <article key={entry.id}>
                {entry.href ? <Link to={entry.href}><Photo image={entry.image ?? product?.image} title={entry.title} /></Link> : <Photo image={entry.image ?? product?.image} title={entry.title} />}
                <h3>{entry.title}</h3>
                {entry.details && <p>{entry.details}</p>}
                {entry.cartItem ? <strong>{amountInWon(entry.cartItem.price)}</strong> : product && <strong>{formatProductPrice(product.price)}</strong>}
                {controls && <div className="my-account__actions">{controls(entry)}</div>}
            </article>;
        })}</div>;
    }

    const actions = (entry: AccountEntry, collection: AccountList) => <>
        {entry.cartItem && <button className="my-account__button my-account__button--dark" type="button" onClick={() => void addEntry(entry)}>장바구니 담기</button>}
        {entry.href && <Link className="my-account__button" to={entry.href} state={collection === "builds" ? { savedBuild: entry.configuration } : undefined}>{collection === "builds" ? "구성 불러오기" : "상품 보기"}</Link>}
        <button className="my-account__button" type="button" onClick={() => confirmRemove(collection, entry)}>삭제</button>
    </>;

    function dashboard() {
        return <>
            <div className="my-account__summary">
                <div className="my-account__identity">{avatarButton()}<Link to={path("profile")}>{displayName} <Pencil size={14} /></Link></div>
                {([["orders", "주문내역", visibleOrders.length, "건"], ["reservations", "시승·피팅 예약", bookings.length, "건"], ["wishlist", "위시리스트", wish.length, "개"], ["builds", "저장한 3D 조합", builds.length, "개"]] as const)
                    .map(([id, label, count, unit]) => <Link key={id} to={path(id)}><span>{label} <ChevronRight size={12} /></span><span><strong>{count}</strong> {unit}</span></Link>)}
            </div>
            <div className="my-account__dashboard">
                <section><h2>자전거 파인더 추천</h2>{finder ? featured(finder, "finder", "추천 결과 다시 보기") :
                    <Empty message="추천받은 자전거가 없어요." to="/bike-finder?from=account" label="자전거 찾기" />}</section>
                <section><h2>최근 저장한 3D 조합 <BrowseLink to={path("builds")} accessibleLabel="전체 보기: 최근 저장한 3D 조합" /></h2>
                    {builds[0] ? featured(builds[0], "builds", "구성 불러오기") : <Empty message="저장한 조합이 없어요." to="/customize" label="커스터마이징 시작" />}</section>
            </div>
            <section className="my-account__recent"><h2>최근 본 상품 <BrowseLink to={path("recent")} accessibleLabel="전체 보기: 최근 본 상품" /></h2>
                {recent.length ? photoGrid(recent.slice(0, 4)) : <Empty message="최근 본 상품이 없어요." to="/products" label="상품 둘러보기" />}</section>
        </>;
    }

    function featured(entry: AccountEntry, section: string, label: string) {
        return <div className="my-account__feature">
            <Photo image={entry.image} title={entry.title} />
            <div><h3>{entry.title}</h3><p>{entry.details}</p>{entry.cartItem && <strong>{amountInWon(entry.cartItem.price)}</strong>}
                <div className="my-account__actions"><Link className={`my-account__button${section === "builds" ? " my-account__button--danger" : ""}`} to={section === "finder" ? path("finder") : entry.href ?? path(section)} state={section === "builds" ? { savedBuild: entry.configuration } : undefined}>{label}</Link></div>
            </div>
        </div>;
    }

    function avatarButton() {
        return <button className="my-account__avatar" type="button" aria-label="프로필 사진 변경" onClick={() => setAvatarOpen(true)}>
            {profile?.image ? <img src={profile.image} alt="" /> : <UserRound size={19} aria-hidden="true" />}
        </button>;
    }

    function orderHistory() {
        const rows = visibleOrders.filter((order) =>
            filter === "전체" || (order.status ?? "진행중") === filter,
        );
        return <>
            {tabs(["전체", "진행중", "배송 완료", "취소", "반품"])}
            {ordersError && <p role="alert">계정 주문 내역을 불러오지 못했어요.</p>}
            {rows.length ? paged(rows, 4, "주문 내역 페이지", (pageRows) => <div className="my-account__rows">{pageRows.map((order) => {
                const status = order.status ?? "진행중";
                const showShipping = status === "진행중" || status === "배송 완료";
                return <article className="my-account__order" key={order.id} data-progress={status === "진행중"}>
                <details open={order.items.length === 1 || undefined}>
                    <summary>{shortDate(order.date)} <span>대표 주문번호 {order.id}</span></summary>
                    {order.items.map((item) => {
                        const isBike = bikes.some((bike) => bike.id === item.productId || bike.id === item.id);
                        const reviewQuery = new URLSearchParams({ purchase: order.id + ":" + item.id });
                        return <div className="my-account__row" key={item.id}>
                            <span className="my-account__status">{orderStatusLabels[status]}</span><OrderBikePhoto image={item.image} title={item.name} />
                            <div className="my-account__order-info">
                                <h3>{item.name}</h3>
                                <p>{[...(item.options ?? []), `수량 ${item.quantity}`].join(" · ")}</p>
                                <strong>{status === "취소" ? "취소 금액 " : status === "반품" ? "환불 금액 " : ""}{amountInWon(item.price * item.quantity)}</strong>
                            </div>
                            <div className="my-account__order-actions">
                                {status === "배송 완료" && isBike && <Link className="my-account__button my-account__button--danger" to={`/community/reviews/write?${reviewQuery}`}>상품 리뷰 쓰기</Link>}
                                {status === "배송 완료" && <Link className="my-account__button" to="/info/returns">반품·환불 안내</Link>}
                                <Link className={`my-account__button${showShipping && isBike ? " my-account__button--outline" : ""}`} to={`/mypage/orders/${order.id}${showShipping && isBike ? "?view=shipping" : ""}`}>{showShipping && isBike ? (order.shipping === "pickup" ? "픽업 정보" : "배송 조회") : "주문 상세"}</Link>
                            </div>
                        </div>;
                    })}
                </details>
                <button className="my-account__order-remove" type="button" aria-label={`주문 ${order.id} 내역 삭제`} onClick={() => setAction({ title: "주문 내역을 삭제할까요?", text: "마이페이지 목록에서 이 내역을 숨깁니다.", danger: true,
                    run: () => { saveAccountEntry(uid, "hidden-orders", { id: order.id, title: "숨긴 주문" }); report("주문 내역을 숨겼어요."); } })}><X size={18} aria-hidden="true" /></button>
            </article>})}</div>) : ordersLoading ? <p role="status">주문 내역을 불러오는 중…</p> : <Empty message="해당 조건의 주문 내역이 없어요." to="/products" label="상품 둘러보기" />}
        </>;
    }

    function reservations() {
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

    function activity() {
        const tab = filter === "전체" ? "리뷰" : filter;
        const reviews = [
            ...getRiderReviews().filter((r) => r.ownerId === uid).map((r) => ({ ...r, href: riderReviewPath(r.id), kind: "bike" as const })),
            ...getStoreReviews().filter((r) => r.ownerId === uid).map((r) => ({ ...r, href: storeReviewPath(r.id), kind: "store" as const })),
        ];
        const entries = tab === "댓글/답글" ? sortItems(ownReviewComments(uid), oldest) : sortItems(list("inquiries"), oldest);
        return <><div className="my-account__list-toolbar">{tabs(["리뷰", "댓글/답글", "문의"], tab)}{sortControl}</div>
            {tab === "리뷰" ? reviews.length ? <div className="my-account__cards">{sortItems(reviews, oldest).map((review) => <article key={review.id}>
                <Link to={review.href}><Photo image={riderReviewImage(review.image)} title={review.title} /><h3>{review.title}</h3></Link>
                <p>{shortDate(review.date)}</p><button className="my-account__button" type="button" onClick={() => setAction({ title: "리뷰를 삭제할까요?", text: review.title, danger: true,
                    run: () => { (review.kind === "bike" ? removeRiderReview : removeStoreReview)(review.id, uid); report("리뷰를 삭제했어요."); } })}>삭제</button>
            </article>)}</div> : <Empty message="작성한 리뷰가 없어요." to="/community" label="커뮤니티로 이동" /> :
                <>{tab === "문의" && <button className="my-account__button" type="button" onClick={() => edit("문의 기록 추가", "inquiries", accountFields.inquiry)}>문의 기록 추가</button>}
                    {entries.length ? <div className="my-account__rows">{entries.map((entry) => <div className="my-account__text-row" key={entry.id}>
                        <div><h3>{entry.href ? <Link to={entry.href}>{entry.title}</Link> : entry.title}</h3><p>{entry.details || entry.fields?.["문의 내용"]}</p><time>{shortDate(entry.date)}</time></div>
                        <button className="my-account__button" type="button" onClick={() => tab === "문의" ? confirmRemove("inquiries", entry) :
                            setAction({ title: "댓글을 삭제할까요?", text: entry.title, danger: true, run: () => { removeOwnComment(uid, entry); report("댓글을 삭제했어요."); } })}>삭제</button>
                    </div>)}</div> : <Empty message={tab === "문의" ? "이 브라우저에 저장한 문의 기록이 없어요." : "작성한 댓글이나 답글이 없어요."} />}</>}
        </>;
    }

    function gearPage(serials = false) {
        const gear = list("gear");
        function card(entry: AccountEntry) {
            const wheel = entry.fields?.["휠 이름"] !== undefined;
            const product = products.find(({ name }) => name === entry.fields?.모델);
            return <article className="my-account__gear-card" key={entry.id}>
                {(entry.image || product?.image) && <Photo image={entry.image ?? product?.image} title={entry.title} />}
                <div className="my-account__info">
                    <div className="my-account__card-header"><h3>{entry.title}</h3>
                        <button className="my-account__button" type="button" aria-label={`${entry.title} 수정`}
                            onClick={() => edit(wheel ? "로발 휠 정보 수정" : "자전거 이름 수정", "gear", wheel ? accountFields.wheel : accountFields.bike, entry)}><Pencil size={14} /></button>
                    </div>
                    <FieldList fields={entry.fields} />
                </div>
            </article>;
        }

        if (serials) return gear.length
            ? <div className="my-account__serials">{gear.map(card)}</div>
            : <Empty message="등록된 자전거 또는 휠이 없어요." to={path("gear")} label="내 장비로 이동" />;

        return <div className="my-account__gear">
            {([
                ["자전거", "자전거 등록", accountFields.bike, false],
                ["로발 휠", "로발 휠 등록", accountFields.wheel, true],
            ] as const).map(([title, button, fields, wheel]) => {
                const entries = gear.filter((entry) => (entry.fields?.["휠 이름"] !== undefined) === wheel);
                return <section key={title}>
                    <div className="my-account__card-header"><h2>{title}</h2>
                        <button className="my-account__button" type="button" onClick={() => edit(button, "gear", fields)}>{button}</button>
                    </div>
                    {entries.length ? <div className="my-account__cards">{entries.map(card)}</div> : <Empty message={`등록된 ${title} 정보가 없어요.`} />}
                </section>;
            })}
        </div>;
    }

    function fitting() {
        return <>
            <p className="my-account__muted my-account__intro">저장한 치수는 상품의 사이즈를 고를 때 참고할 수 있어요.</p>
            <section className="my-account__fit-banner">
                <div><h2>바디지오메트리 핏</h2><p>매장에서 자전거와 장비의 피팅을 받아보세요.</p></div>
                <div className="my-account__actions">
                    <Link className="my-account__button" to="/dealers">가까운 매장 찾기</Link>
                    <Link className="my-account__button my-account__button--dark" to="/dealers/reserve">피팅 예약하기</Link>
                </div>
            </section>
            <h2 className="my-account__fit-heading">집에서 피팅하기</h2>
            <div className="my-account__details my-account__fit-details">{([
                ["bikeFit", "자전거 사이즈 측정", accountFields.bikeFit],
                ["shoeFit", "신발 사이즈 찾기", accountFields.shoeFit],
                ["kitFit", "용품 사이즈", accountFields.kitFit],
            ] as const).map(([key, title, fields]) => {
                const entry = list("fitting").find(({ id }) => id === key);
                return <article key={key} className="my-account__info" data-fit={key}>
                    <div className="my-account__card-header"><h3>{title}</h3>
                        <button type="button" className="my-account__button" onClick={() => edit(`${title} 수정`, "fitting", fields, entry, key)}>치수 수정</button>
                    </div>
                    <FieldList fields={Object.fromEntries(fields.map((field) => [field, entry?.fields?.[field] ?? ""]))} />
                </article>;
            })}</div>
        </>;
    }

    function settings(name: "addresses" | "payments", title: string, fields: readonly string[]) {
        const entries = list(name);
        return <>
            <div className="my-account__toolbar"><button className="my-account__button" type="button" onClick={() => edit(title, name, fields)}>{title}</button></div>
            {name === "payments" && <p className="my-account__muted">시연용 결제 수단은 선택한 카드사와 테스트 번호의 끝 4자리만 저장해요.</p>}
            {entries.length ? <div className="my-account__details">{entries.map((entry, index) => <article key={entry.id} className="my-account__info">
                <h3>{entry.title} {index === 0 && <span className="my-account__status">기본</span>}</h3><FieldList fields={entry.fields?.연락처 !== undefined ? { ...entry.fields, 연락처: formatContactPhone(entry.fields.연락처) } : entry.fields} />
                <div className="my-account__actions">
                    {index > 0 && <button className="my-account__button" type="button" onClick={() => { saveAccountEntry(uid, name, entry); report("기본 항목으로 설정했어요."); }}>기본으로 설정</button>}
                    <button className="my-account__button" type="button" onClick={() => edit(title.replace("추가", "수정"), name, fields, entry)}>수정</button>
                    <button className="my-account__button my-account__button--outline" type="button" onClick={() => confirmRemove(name, entry)}>삭제</button>
                </div>
            </article>)}</div> : <Empty message={name === "payments" ? "등록된 결제 수단이 없어요." : "등록된 배송 주소가 없어요."} />}
        </>;
    }

    async function saveAvatar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const file = new FormData(event.currentTarget).get("avatar");
        if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1_000_000) {
            setError("1MB 이하의 JPG, PNG 또는 WebP 사진을 선택해 주세요.");
            return;
        }
        setPending(true);
        try {
            const image = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result)); reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            saveAccountEntry(uid, "profile", { ...profile, id: "profile", title: displayName, image });
            setAvatarOpen(false);
            report("프로필 사진을 변경했어요.");
        } catch { setError("사진을 저장하지 못했어요."); }
        finally { setPending(false); }
    }

    async function withdraw(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!consent || pending) return;
        const password = String(new FormData(event.currentTarget).get("password") ?? "");
        setPending(true);
        setError("");
        try {
            const sdk = await import("firebase/auth");
            if (user.providerData.some(({ providerId }) => providerId === "password") && user.email) {
                await sdk.reauthenticateWithCredential(user, sdk.EmailAuthProvider.credential(user.email, password));
            } else {
                const { googleProvider } = await import("../../firebase/firebase");
                await sdk.reauthenticateWithPopup(user, googleProvider);
            }
            await sdk.deleteUser(user);
        } catch {
            setError("본인 확인 또는 계정 삭제에 실패했어요. 로그인 정보를 확인해 주세요.");
            setPending(false);
            return;
        }
        try { clearAccountLists(uid); }
        finally { onWithdraw(); }
    }

    async function logout() {
        setPending(true);
        try { const { auth } = await import("../../firebase/firebase"); await auth.signOut(); }
        catch { setError("로그아웃을 완료하지 못했어요."); }
        finally { setPending(false); }
    }

    let content: ReactNode;
    switch (current) {
        case "orders": content = orderHistory(); break;
        case "reservations": content = reservations(); break;
        case "wishlist": case "builds": {
            const items = sortItems(current === "wishlist" ? wish : builds, oldest);
            content = <>{sortControl}{items.length ? paged(items, 6, `${heading} 페이지`, (pageItems) => photoGrid(pageItems, (entry) => actions(entry, current))) : <Empty
                message={current === "wishlist" ? "위시리스트가 비어 있어요." : "저장한 3D 조합이 없어요."}
                to={current === "wishlist" ? "/products" : "/customize"} label={current === "wishlist" ? "상품 둘러보기" : "커스터마이징 시작"} />}</>;
            break;
        }
        case "activity": content = activity(); break;
        case "gear": content = gearPage(); break;
        case "serials": content = gearPage(true); break;
        case "finder": content = finder ? <>{featured(finder, "result", "상품 자세히 보기")}<div className="my-account__actions"><Link className="my-account__button" to="/bike-finder?from=account-finder">다시 시작</Link>
            {finder.productId && <button className="my-account__button my-account__button--dark" type="button" onClick={() => void addEntry(finder)}>장바구니 담기</button>}</div></> : <Empty message="저장된 추천 결과가 없어요." to="/bike-finder?from=account-finder" label="자전거 찾기" />; break;
        case "fitting": content = fitting(); break;
        case "addresses": content = settings("addresses", "배송 주소 추가", accountFields.address); break;
        case "payments": content = settings("payments", "결제 수단 추가", accountFields.payment); break;
        case "recent": content = recent.length ? photoGrid(recent) : <Empty message="최근 본 상품이 없어요." to="/products" label="상품 둘러보기" />; break;
        case "profile": content = profilePage(); break;
        default: content = dashboard();
    }

    const closeModal = () => { if (!pending) { setAction(undefined); setEditor(undefined); setAvatarOpen(false); setWithdrawOpen(false); setError(""); } };
    const errorText = error && <p className="my-account__error" role="alert">{error}</p>;
    return <div className="my-account">
        <Breadcrumbs className="my-account__breadcrumb" items={[{ label: "마이페이지", to: path() }, ...(current === "home" ? [] : [{ label: heading }])]} />
        <div className="my-account__layout">
            <aside className="my-account__sidebar">
                <Link className="my-account__wordmark" to={path()}>MY ACCOUNT</Link>
                <Link className="my-account__name" to={path("profile")}>{displayName} <Pencil size={12} /></Link>
                <nav aria-label="마이페이지 메뉴">
                    <Link className="my-account__home-link" to={path()} aria-current={current === "home" ? "page" : undefined}>마이페이지</Link>
                    {accountSections.map(({ title, links }) => <section key={title}><h2>{title}</h2>
                        {links.map(([id, label]) => <Link key={id} to={path(id)} aria-current={current === id ? "page" : undefined}>{label}</Link>)}
                    </section>)}
                </nav>
                <button className="my-account__logout" type="button" disabled={pending} onClick={() => void logout()}>로그아웃</button>
            </aside>
            <section className="my-account__content" data-section={current} aria-label={heading}>
                {current === "profile" && <Link className="my-account__back" to={path()}><ArrowLeft size={14} /> 마이페이지</Link>}
                {current === "serials" && <Link className="my-account__back" to={path("gear")}><ArrowLeft size={14} /> My Gear</Link>}
                <h1 className={current === "home" ? "my-account__sr-only" : undefined}>{heading}</h1>
                {notice && <div className="my-account__toast"><p role="status"><CircleCheck size={18} aria-hidden="true" />{notice}</p><button type="button" aria-label="안내 닫기" onClick={() => setNotice("")}><X size={16} /></button></div>}
                {!action && !editor && !avatarOpen && !withdrawOpen && errorText}
                {content}
            </section>
        </div>
        {action && <AccountDialog title={action.title} onClose={closeModal}><p>{action.text}</p>{errorText}<div className="my-account__actions">
            <button className="my-account__button" type="button" onClick={closeModal}>닫기</button>
            <button className={`my-account__button my-account__button--${action.danger ? "danger" : "dark"}`} type="button" disabled={pending} onClick={async () => {
                setPending(true); setError("");
                try { await action.run(); setAction(undefined); }
                catch { setError("변경 사항을 저장하지 못했어요."); }
                finally { setPending(false); }
            }}>{action.label ?? "삭제"}</button>
        </div></AccountDialog>}
        {editor && <AccountDialog title={editor.title} onClose={closeModal} variant={editor.fixedId ?? editor.list}><form onSubmit={(event) => void submitEditor(event)}>
            {editor.fields.map((field, index) => <label key={field}>{field}
                {field === "카드 종류" ? <select name={field} defaultValue={editor.entry?.fields?.[field] ?? ""} required><option value="">카드사 선택</option>{demoCardIssuers.map((name) => <option key={name}>{name}</option>)}</select> :
                    field === "테스트 카드 번호" ? <><input name={field} inputMode="numeric" autoComplete="off" maxLength={19} required /><small>시연용 번호 {demoCardNumber}만 입력해 주세요.</small></> :
                    field === "아치 높이" ? <select name={field} defaultValue={editor.entry?.fields?.[field] ?? ""}><option value="">선택</option>{["낮음", "보통", "높음"].map((option) => <option key={option}>{option}</option>)}</select> :
                    field === "문의 내용" ? <textarea name={field} defaultValue={editor.entry?.fields?.[field]} maxLength={500} required /> :
                        field === "연락처" ? <PhoneInput name={field} autoComplete="tel" placeholder="010-0000-0000" defaultValue={editor.entry?.fields?.[field]} /> :
                        <input name={field} defaultValue={editor.entry?.fields?.[field]} maxLength={field === "끝 4자리" ? 4 : 120}
                            pattern={field === "끝 4자리" ? "[0-9]{4}" : undefined} inputMode={field === "끝 4자리" ? "numeric" : undefined}
                            type={field === "생년월일" ? "date" : "text"}
                            required={index === 0 || (editor.list === "addresses" && (field === "받는 분" || field === "주소")) || field === "끝 4자리"} />}
            </label>)}
            {errorText}<div className="my-account__actions"><button className="my-account__button" type="button" onClick={closeModal}>취소</button>
                <button className="my-account__button my-account__button--dark" disabled={pending} type="submit">저장</button></div>
        </form></AccountDialog>}
        {avatarOpen && <AccountDialog title="프로필 사진 변경" onClose={closeModal} variant="avatar"><form onSubmit={(event) => void saveAvatar(event)}>
            <label><Camera size={20} /> 사진 선택<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required /></label>
            {errorText}<div className="my-account__actions"><button className="my-account__button" type="button" onClick={closeModal}>취소</button><button className="my-account__button my-account__button--dark" disabled={pending} type="submit">사진 저장</button></div>
        </form></AccountDialog>}
        {withdrawOpen && <AccountDialog title="정말 회원 탈퇴하시겠어요?" onClose={closeModal} variant="withdraw"><form onSubmit={(event) => void withdraw(event)}>
            <p>계정이 삭제되며, 이 계정으로 다시 로그인할 수 없어요. 작성한 공개 글은 별도로 삭제할 수 있습니다.</p>
            {user.providerData.some(({ providerId }) => providerId === "password") && <label>현재 비밀번호<input type="password" name="password" autoComplete="current-password" required /></label>}
            <label className="my-account-dialog__check"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />위 내용을 확인했고 회원 탈퇴에 동의합니다.</label>
            {errorText}<div className="my-account__actions"><button className="my-account__button" type="button" onClick={closeModal}>돌아가기</button><button className="my-account__button my-account__button--danger" disabled={!consent || pending} type="submit">회원 탈퇴</button></div>
        </form></AccountDialog>}
    </div>;
}

function FieldList({ fields }: { fields?: Record<string, string> }) {
    return <dl>{Object.entries(fields ?? {}).map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value || "미입력"}</dd></div>)}</dl>;
}
