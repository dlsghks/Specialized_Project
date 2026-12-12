import { cardTypes, demoCardIssuers, demoCardNumber } from "../../data/demoCards";
import { saveAccountBooking, useAccountBookings } from "../../data/accountBookings";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { Pagination } from "../../components/ui/Pagination";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { ArrowLeft, Camera, CircleCheck, Pencil, UserRound, X } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { PhoneInput } from "../../components/forms/PhoneInput";
import { formatContactPhone } from "../../utils/contactPhone";
import { WishlistOptions } from "../../components/account/WishlistOptions";
import { AccountDialog } from "../../components/account/AccountDialog";
import { accountFields, accountSections } from "../../data/accountSections";
import { clearAccountLists, readAccountList, saveAccountEntry, writeAccountList, type AccountEntry, type AccountList } from "../../data/accountActivity";
import { addCartItem, useShop } from "../../data/commerce";
import { products } from "../../data/products";
import { productDetailPage } from "../../data/verifiedProductOptions";
import { DashboardSection } from "./sections/DashboardSection";
import { OrdersSection } from "./sections/OrdersSection";
import { ReservationsSection } from "./sections/ReservationsSection";
import { ActivitySection } from "./sections/ActivitySection";
import { GearSection } from "./sections/GearSection";
import { FittingSection } from "./sections/FittingSection";
import { DeliveryAddressFields } from "./sections/DeliveryAddressFields";
import { SettingsSection } from "./sections/SettingsSection";
import { ProfileSection } from "./sections/ProfileSection";
import { FinderSection, RecentProductsSection, SavedProductsSection } from "./sections/ProductSections";
import { path } from "./sections/sectionNavigation";
import type { Action, Editor } from "./sections/sectionTypes";
import "../../styles/pages/MyPage.scss";

const allSections = accountSections.flatMap(({ links }) => [...links]);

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
    const [noticeDetail, setNoticeDetail] = useState("");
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
        // 안내 문구가 있는 완료 안내는 시안대로 2초만 보여 준다
        const timer = window.setTimeout(() => setNotice(""), noticeDetail ? 2000 : 3200);
        return () => window.clearTimeout(timer);
    }, [notice, noticeDetail, revision]);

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
    const report = (message: string, detail = "") => { setError(""); setNotice(message); setNoticeDetail(detail); setRevision((n) => n + 1); };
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

    function tabs(values: readonly string[], selected = filter, labels: Readonly<Record<string, string>> = {}) {
        return <div className="my-account__tabs" aria-label="목록 필터">
            {values.map((value) => <button key={value} type="button" aria-pressed={selected === value}
                onClick={() => updateParam("filter", value)}>{labels[value] ?? value}</button>)}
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

    const [wishProduct, setWishProduct] = useState<(typeof products)[number]>();
    async function addEntry(entry: AccountEntry) {
        try {
            if (entry.cartItem) await addCartItem(entry.cartItem);
            else {
                const product = products.find(({ id }) => id === entry.productId);
                if (!product || product.price == null) {
                    setError("현재 장바구니에 담을 수 없는 상품이에요.");
                    return;
                }
                if (current === "wishlist") {
                    setWishProduct(product);
                    return;
                }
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

    function avatarButton() {
        return <button className="my-account__avatar" type="button" aria-label="프로필 사진 변경" onClick={() => setAvatarOpen(true)}>
            {profile?.image ? <img src={profile.image} alt="" /> : <UserRound size={19} aria-hidden="true" />}
        </button>;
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
        case "orders": content = <OrdersSection {...{ visibleOrders, ordersLoading, ordersError, uid, filter, tabs, paged, report }} showReturns={() => updateParam("filter", "반품")} />; break;
        case "reservations": content = <ReservationsSection {...{ bookings, bookingsLoading, bookingsError, filter, tabs, paged, confirmRemove }} />; break;
        case "wishlist": case "builds":
            content = <SavedProductsSection entries={current === "wishlist" ? wish : builds} {...{ current, heading, oldest, sortControl, paged, addEntry, confirmRemove }} />;
            break;
        case "activity": content = <ActivitySection inquiries={list("inquiries")} {...{ filter, uid, oldest, tabs, sortControl, edit, confirmRemove, setAction, report }} />; break;
        case "gear": case "serials": content = <GearSection gear={list("gear")} edit={edit} serials={current === "serials"} />; break;
        case "finder": content = <FinderSection finder={finder} addEntry={addEntry} />; break;
        case "fitting": content = <FittingSection entries={list("fitting")} edit={edit} />; break;
        case "addresses": case "payments":
            content = <SettingsSection name={current} entries={list(current)}
                title={current === "addresses" ? "배송 주소 추가" : "결제 수단 추가"}
                fields={current === "addresses" ? accountFields.address : accountFields.payment} {...{ uid, edit, report, confirmRemove }} />;
            break;
        case "recent": content = <RecentProductsSection entries={recent} />; break;
        case "profile":
            content = <ProfileSection email={user.email ?? ""} {...{ displayName, profile, pending, profileFormVersion, saveProfile }}
                onReset={() => { setProfileFormVersion((version) => version + 1); setError(""); }}
                onWithdraw={() => { setConsent(false); setError(""); setWithdrawOpen(true); }} />;
            break;
        default: content = <DashboardSection avatar={avatarButton()} orderCount={visibleOrders.length}
            bookingCount={bookings.length} wishlistCount={wish.length} {...{ displayName, builds, recent, finder }} />;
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
                {notice && (noticeDetail ? <div className="my-account__toast" data-detail role="status"><CircleCheck size={20} aria-hidden="true" /><div><p>{notice}</p><p>{noticeDetail}</p></div><button type="button" aria-label="안내 닫기" onClick={() => setNotice("")}><X size={20} /></button></div>
                    : <div className="my-account__toast"><p role="status"><CircleCheck size={18} aria-hidden="true" />{notice}</p><button type="button" aria-label="안내 닫기" onClick={() => setNotice("")}><X size={16} /></button></div>)}
                {!action && !editor && !avatarOpen && !withdrawOpen && errorText}
                {content}
            </section>
        </div>
        {wishProduct && <WishlistOptions product={wishProduct} onClose={() => setWishProduct(undefined)}
            onAdd={async item => {
                try { await addCartItem(item); report("장바구니에 담았어요."); }
                catch { setError("장바구니에 담지 못했어요."); }
            }} />}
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
            {editor.fields.map((field, index) => {
                if (editor.list === "addresses") {
                    if (field === "우편번호") return <DeliveryAddressFields key={field} fields={editor.entry?.fields} />;
                    if (field === "주소" || field === "상세 주소") return null;
                }
                return <label key={field}>{field}
                {field === "카드 종류" ? <select name={field} defaultValue={editor.entry?.fields?.[field] ?? ""} required><option value="">카드사 선택</option>{demoCardIssuers.map((name) => <option key={name}>{name}</option>)}</select> :
                    field === "카드 구분" ? <select name={field} defaultValue={editor.entry?.fields?.[field] ?? cardTypes[0]} required>{cardTypes.map(type => <option key={type}>{type}</option>)}</select> :
                    field === "테스트 카드 번호" ? <><input name={field} inputMode="numeric" autoComplete="off" maxLength={19} required /><small>시연용 번호 {demoCardNumber}만 입력해 주세요.</small></> :
                    field === "아치 높이" ? <select name={field} defaultValue={editor.entry?.fields?.[field] ?? ""}><option value="">선택</option>{["낮음", "보통", "높음"].map((option) => <option key={option}>{option}</option>)}</select> :
                    field === "문의 내용" ? <textarea name={field} defaultValue={editor.entry?.fields?.[field]} maxLength={500} required /> :
                        field === "연락처" ? <PhoneInput name={field} autoComplete="tel" placeholder="010-0000-0000" defaultValue={editor.entry?.fields?.[field]} /> :
                        <input name={field} defaultValue={editor.entry?.fields?.[field]} maxLength={field === "끝 4자리" ? 4 : 120}
                            pattern={field === "끝 4자리" ? "[0-9]{4}" : undefined} inputMode={field === "끝 4자리" ? "numeric" : undefined}
                            type={field === "생년월일" ? "date" : "text"}
                            required={index === 0 || (editor.list === "addresses" && field === "받는 분") || field === "끝 4자리"} />}
                </label>;
            })}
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
