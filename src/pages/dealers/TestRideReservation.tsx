import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getAccountUser, readAccountList } from "../../data/accountActivity";
import { saveAccountBooking } from "../../data/accountBookings";
import { PhoneInput } from "../../components/forms/PhoneInput";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { SizeChartDialog, SizeFinderDialog } from "../../components/products/SizeGuideDialogs";
import { TestRideStoreDialog, formatStoreDistance } from "../../components/dealers/TestRideStoreDialog";
import { isContactPhone } from "../../utils/contactPhone";
import { findTestRideStore, testRideStores, type TestRideService, type TestRideStore } from "../../data/testRideStores";
import { dealerDistanceMeters } from "../../utils/dealerDistance";
import { bikes } from "../../data/products";
import "../../styles/pages/TestRideReservation.scss";

const models = bikes.filter(b => b.id === "roubaix-sl8-comp" || b.id === "4293534");
const steps = ["모델·사이즈 선택", "매장·일정 선택", "예약"];
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const serviceNotes: Record<TestRideService, string> = {
    "시승": "선택한 자전거를 타고 매장 주변을 시승해요.",
    "피팅": "라이더 체형에 맞춰 기본 피팅을 받아요.",
    "시승 + 피팅": "기본 피팅 후 같은 자전거로 시승해요.",
};
const times = ["10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const demoUnavailableDays = new Set([7, 14, 21]);
const demoBooked = new Set(["11:00", "15:00"]);
const demoSoldOut: Record<string, string[]> = { "4293534": ["58"], "roubaix-sl8-comp": ["44"] };
const dateKeyFor = (date: Date) => [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0"),
].join("-");

type LinkedStore = { name: string; address?: string; id?: string; latitude?: number; longitude?: number };
type BookingDraft = {
    store?: LinkedStore;
    model: string;
    size: string;
    service: TestRideService;
    storeId: string;
    date: string;
    time: string;
};

export const TestRideReservation = () => {
    const location = useLocation();
    const navigate = useNavigate();
    // 대리점 찾기에서 로그인·회원가입 후 돌아오면 헤더 아래에 약 3초간 안내 토스트를 띄운다.
    const [resumeToast, setResumeToast] = useState(() => location.state?.resumedBooking ? String(location.state?.store?.name ?? "선택한 매장") : "");
    useEffect(() => {
        if (!resumeToast) return;
        // 새로고침이나 뒤로가기로 다시 들어와도 토스트가 반복되지 않게 표시 여부만 지운다 (매장 정보는 유지).
        navigate(location.pathname + location.search, { replace: true, state: { ...location.state, resumedBooking: false } });
        const timer = window.setTimeout(() => setResumeToast(""), 3000);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const draft = location.state?.bookingDraft as BookingDraft | undefined;
    const [account, setAccount] = useState<"checking" | "guest" | "member" | "unavailable">("checking");
    useEffect(() => {
        let active = true;
        let stop: (() => void) | undefined;
        const unavailable = () => { if (active) setAccount("unavailable"); };
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) stop = auth.onAuthStateChanged((user) => setAccount(user ? "member" : "guest"), unavailable);
        }).catch(unavailable);
        return () => { active = false; stop?.(); };
    }, []);
    const linkedStore = (location.state?.store ?? draft?.store) as LinkedStore | undefined;
    const preferredStore: string | undefined = linkedStore?.name;
    const storeKey = (name: string) => name.normalize("NFKC").replace(/\s+/g, "").replace(/^스페셜라이즈드/, "");
    const linkedPoint = linkedStore && Number.isFinite(linkedStore.latitude) && Number.isFinite(linkedStore.longitude)
        ? { latitude: Number(linkedStore.latitude), longitude: Number(linkedStore.longitude) } : undefined;
    // 대리점 찾기(카카오맵)에서 고른 매장은 이름이나 위치(300m 이내)로 공식 매장 목록과 맞춘다.
    // 대리점 찾기에서 넘어온 매장: id·이름(별칭) → 이름 → 300m 이내 순으로 등록 매장과 연결한다.
    const linkedMatch = linkedStore && (findTestRideStore(linkedStore.name, linkedStore.id)
        ?? testRideStores.find((entry) => storeKey(entry.name) === storeKey(linkedStore.name)
            || (linkedPoint && dealerDistanceMeters(linkedPoint, entry) < 300)));
    // 목록에 없는 매장이면 모든 모델·서비스로 예약할 수 있게 목록 앞에 더한다.
    const reservableStores: readonly TestRideStore[] = linkedStore && !linkedMatch
        ? [{ id: "linked-store", name: linkedStore.name, address: linkedStore.address ?? "", latitude: linkedPoint?.latitude ?? NaN,
            longitude: linkedPoint?.longitude ?? NaN, phone: "" }, ...testRideStores]
        : testRideStores;
    const preferredId = linkedStore ? linkedMatch?.id ?? "linked-store" : undefined;
    const requestedModel = new URLSearchParams(location.search).get("model");
    const [service] = useState<TestRideService>(draft?.service ?? "시승 + 피팅");
    const [storeId, setStoreId] = useState(draft?.storeId ?? "");
    const [coordinates, setCoordinates] = useState<GeolocationCoordinates>();
    const locationAsked = useRef(false);
    const [sizeDialog, setSizeDialog] = useState<"finder" | "chart">();
    const [storeDialog, setStoreDialog] = useState(false);
    const aiModel = models.find(({ id }) => id === requestedModel);
    const [step,setStep] = useState(draft ? 2 : 0);
    const [model,setModel] = useState(() => models.find(({ id }) => id === (draft?.model ?? requestedModel))?.id ?? "");
    const [size,setSize] = useState(draft?.size ?? "");
    const [date,setDate] = useState(draft?.date ?? "");
    const [time,setTime] = useState(draft?.time ?? "");
    const [name,setName] = useState("");
    const [phone,setPhone] = useState("");
    const [memo,setMemo] = useState("");
    const [month,setMonth] = useState(() => draft?.date ? new Date(`${draft.date.slice(0, 7)}-01T00:00:00`) : new Date(new Date().getFullYear(),new Date().getMonth(),1));
    const bike = models.find(b => b.id === model);
    const sizesFor = (entry: typeof bike) => entry?.page?.sizes ?? entry?.filters?.["사이즈"]?.map(value => ({value, available:true})) ?? [];
    const sizes = sizesFor(bike).map(s => ({...s, available: s.available !== false && !demoSoldOut[model]?.includes(String(s.value))}));
    // 모델을 고르기 전에도 사이즈 영역의 자리를 보여 주되, 고를 수 없게 둔다.
    const sizeChoices = bike ? sizes : sizesFor(models[0]).map(s => ({ ...s, available: false }));
    // 가까운 순 정렬: 내 위치를 알면 내 위치에서, 아니면 대리점 찾기에서 고른 매장에서 잰다.
    // 화면에 보이는 거리(km)는 내 위치를 알 때만 표시한다.
    const origin = coordinates ?? linkedPoint;
    const measure = (point: { latitude: number; longitude: number } | undefined, entry: TestRideStore) =>
        point && Number.isFinite(entry.latitude) && Number.isFinite(entry.longitude) ? dealerDistanceMeters(point, entry) : undefined;
    const availableStores = reservableStores
        .map((entry) => ({ ...entry, distance: measure(coordinates, entry), rank: measure(origin, entry) ?? Infinity }))
        .sort((a, b) => a.rank - b.rank);
    const store = availableStores.find(({ id }) => id === storeId);

    // 매장 팝업을 처음 열 때 한 번만 현재 위치를 묻는다. 거부하면 위치 없이 목록을 보여 준다.
    const openStoreDialog = () => {
        setStoreDialog(true);
        if (locationAsked.current || coordinates || !navigator.geolocation) return;
        locationAsked.current = true;
        navigator.geolocation.getCurrentPosition(({ coords }) => setCoordinates(coords), () => {}, { timeout: 10000 });
    };

    const resetSchedule = () => { setDate(""); setTime(""); };
    const selectStore = (id: string) => {
        if (id !== storeId) { setStoreId(id); resetSchedule(); }
    };

    const today = new Date(); today.setHours(0,0,0,0);
    const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    const dateKey = (d:number) => [month.getFullYear(),String(month.getMonth()+1).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
    // 달력은 앞뒤 달 날짜까지 채워 주 단위로 보여 준다.
    const calendarCells = Array.from({ length: Math.ceil((month.getDay() + days) / 7) * 7 },
        (_, i) => new Date(month.getFullYear(), month.getMonth(), i - month.getDay() + 1));
    const openTimes = times.filter((t) => !demoBooked.has(t));
    const pickedDate = date ? new Date(`${date}T00:00:00`) : undefined;
    const dateLabel = pickedDate ? `${pickedDate.getMonth() + 1}월 ${pickedDate.getDate()}일 ${weekdays[pickedDate.getDay()]}요일` : "";
    const phoneValid = isContactPhone(phone);
    const validModel = Boolean(bike && sizes.some((entry) => String(entry.value) === size && entry.available));
    const validSchedule = Boolean(store && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= dateKeyFor(today) &&
        times.includes(time) && !demoUnavailableDays.has(Number(date.slice(-2))) && !demoBooked.has(time));
    const ready = [validModel, validModel && validSchedule, validModel && validSchedule && Boolean(name.trim()) && phoneValid][step];
    const bookingSaved = useRef(false);
    const bookingId = useRef<string | undefined>(undefined);
    const [saving, setSaving] = useState(false);
    const [confirmedId, setConfirmedId] = useState("");
    const goToLogin = () => navigate("/login", {
        state: { returnTo: "/dealers/reserve", store: linkedStore, bookingDraft: { store: linkedStore, model, size, service, storeId, date, time } satisfies BookingDraft },
    });
    const [saveError, setSaveError] = useState("");
    // 예약자 정보 단계에 들어오면 회원 정보로 비어 있는 이름·연락처를 채운다.
    useEffect(() => {
        if (step !== 2 || account !== "member") return;
        let active = true;
        void getAccountUser().then((user) => {
            if (!active || !user) return;
            const fields = readAccountList(user.uid, "profile")[0]?.fields;
            setName((current) => current || fields?.이름 || user.displayName || "");
            setPhone((current) => current || fields?.연락처 || user.phoneNumber || "");
        }).catch(() => {});
        return () => { active = false; };
    }, [step, account]);
    const advance = async () => {
        if (!ready) return;
        if (step !== 2) {
            if (step === 0 && preferredId && availableStores.some(({ id }) => id === preferredId)) selectStore(preferredId);
            setStep((current) => current + 1);
            window.scrollTo(0, 0);
            return;
        }
        if (bookingSaved.current || !bike || !store) return;
        bookingSaved.current = true;
        setSaveError("");
        setSaving(true);
        try {
            const user = await getAccountUser();
            if (!user) {
                bookingSaved.current = false;
                goToLogin();
                return;
            }
            // 예약번호: TR-예약일-4자리 숫자 (예: TR-20261212-0014)
            const id = bookingId.current ??= `TR-${date.replaceAll("-", "")}-${String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0")}`;
            await saveAccountBooking(user.uid, {
                id, title: bike.name, image: bike.image,
                date, status: "예정", details: `${service} · 사이즈 ${size}`,
                fields: { 매장: store.name, 시간: time },
            });
            setConfirmedId(id);
            window.scrollTo(0, 0);
        } catch {
            bookingSaved.current = false;
            setSaveError("예약 내역을 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            setSaving(false);
        }
    };
    const scheduleLabel = pickedDate ? `${pickedDate.getFullYear()}년 ${pickedDate.getMonth() + 1}월 ${pickedDate.getDate()}일 (${weekdays[pickedDate.getDay()]})${time ? ` ${time}` : ""}` : "미선택";
    const summaryRows = <>
        <div><dt>서비스</dt><dd>{service}</dd></div>
        <div><dt>모델 · 사이즈</dt><dd>{bike ? `${bike.name}${size ? ` · ${size}` : ""}` : "미선택"}</dd></div>
        <div><dt>매장</dt><dd>{store?.name ?? "미선택"}</dd></div>
        <div><dt>예약 일시</dt><dd>{scheduleLabel}</dd></div>
    </>;
    const summary = <dl>{summaryRows}</dl>;
    const completeNotes: Record<TestRideService, string> = {
        "시승": "예약 시간에 방문하시면 바로 시승을 진행해요.",
        "피팅": "예약 시간에 방문하시면 기본 피팅을 진행해요.",
        "시승 + 피팅": "예약 시간에 방문하시면 기본 피팅 후 시승을 진행해요.",
    };
    const progress = step;
    const selection = [bike?.name, bike && (size || "사이즈 미선택")].filter((part): part is string => Boolean(part));
    return <main className="test-ride">
        <Breadcrumbs className="test-ride__breadcrumb" items={[{ label: "대리점 찾기", to: "/dealers" }, { label: "시승·피팅 예약" }]} />
        <header><h1>TEST RIDE BOOKING</h1><p>시승·피팅 예약</p></header>
        {resumeToast && <p className="test-ride__toast" role="status">로그인되었어요. {resumeToast} 예약을 이어서 진행해 주세요.</p>}
        {confirmedId ? <section className="test-ride__done" aria-labelledby="reservation-complete-title">
            <div className="test-ride__done-message">
                <b aria-hidden="true"><svg viewBox="0 0 30 30"><path d="M7 15.5l5.25 5L23 9.5" /></svg></b>
                <h2 id="reservation-complete-title">{service} 예약이 완료됐어요</h2>
                <p>{completeNotes[service]}</p>
            </div>
            <dl>
                <div><dt>예약번호</dt><dd>{confirmedId}</dd></div>
                {summaryRows}
            </dl>
            <div className="test-ride__done-actions">
                <Link to="/dealers">대리점 찾기로 돌아가기</Link>
                <Link className="primary" to="/mypage?section=reservations">예약 내역 보기</Link>
            </div>
        </section> : <>
        <ol className="test-ride__steps">{steps.map((label, i) => <li key={label} aria-current={progress === i ? "step" : undefined}
            data-active={progress === i} data-done={progress > i}><b>{progress > i ? <svg viewBox="0 0 18 18" aria-label="완료"><path d="M3.75 9.5l3.5 3.25 7-7.5" /></svg> : String(i + 1).padStart(2, "0")}</b><span>{label}</span></li>)}</ol>
        {step === 0 && <section className="test-ride__pick">
            <div className="test-ride__intro">
                <h2>모델·사이즈 선택</h2>
                <p>{requestedModel && !aiModel ? "추천 모델의 시승 일정이 등록되지 않았어요. 예약 가능한 다른 모델을 선택해 주세요." : validModel ? "선택한 모델과 사이즈를 확인해 주세요." : bike ? "시승할 사이즈를 선택해 주세요." : "시승을 원하는 자전거 모델과 사이즈를 골라 주세요."}</p>
            </div>
            <div className="test-ride__group">
                <div className="test-ride__group-heading"><div><h3>모델 선택</h3><small>{preferredStore ? `${preferredStore.replace(/^스페셜라이즈드\s*/, "")}에서 시승 가능한 모델` : "시승할 모델 1개를 선택해 주세요."}</small></div></div>
                <div className="test-ride__models">{models.map(b => <button key={b.id} type="button" aria-pressed={model === b.id}
                    onClick={() => { if (model !== b.id) { setModel(b.id); setSize(""); selectStore(""); } }}>
                    <span className="test-ride__model-image"><img src={b.image} alt="" /></span>
                    <span className="test-ride__model-info">
                        <span><small>{b.category}</small><strong>{b.name}</strong></span>
                        <i className="test-ride__radio" aria-hidden="true" />
                    </span>
                </button>)}</div>
            </div>
            <div className="test-ride__group" data-disabled={!bike}>
                <div className="test-ride__group-heading">
                    <div><h3>사이즈 선택</h3><small>{bike ? "시승할 사이즈를 선택해 주세요." : "모델을 먼저 선택하면 사이즈를 고를 수 있어요."}</small></div>
                    <nav className="test-ride__size-links" aria-label="사이즈 안내">
                        <button type="button" aria-haspopup="dialog" onClick={() => setSizeDialog("finder")}>나의 사이즈 알아보기</button>
                        <button type="button" aria-haspopup="dialog" onClick={() => setSizeDialog("chart")}>사이즈 가이드</button>
                    </nav>
                </div>
                <div className="test-ride__sizes">{sizeChoices.map(s => <button key={s.value} type="button" disabled={!s.available} aria-pressed={size === String(s.value)}
                    onClick={() => { if (size !== String(s.value)) { setSize(String(s.value)); selectStore(""); } }}>
                    {s.value}{bike && !s.available && <small className="test-ride__soldout">품절</small>}</button>)}</div>
                {bike && <small className="test-ride__demo-note">일부 사이즈의 품절 상태는 시연용 예시입니다.</small>}
            </div>
            <SizeFinderDialog open={sizeDialog === "finder"} onClose={() => setSizeDialog(undefined)}
                sizes={bike ? sizes.filter(({ available }) => available).map(({ value }) => String(value)) : undefined}
                onSelect={(value) => { if (size !== value) { setSize(value); selectStore(""); } }} />
            <SizeChartDialog open={sizeDialog === "chart"} onClose={() => setSizeDialog(undefined)}
                series={(bike ?? models[0]).name.replace(/^S-Works\s+/i, "").split(/\s+/)[0]} />
        </section>}
        {step === 1 && <section className="test-ride__plan">
            <div className="test-ride__intro">
                <h2>매장·일정 선택</h2>
                <p className="test-ride__plan-model">{bike?.name}{size ? `  ·  사이즈 ${size}` : ""}</p>
            </div>
            <div className="test-ride__schedule">
                <article className="test-ride__card test-ride__card--store">
                    <div className="test-ride__card-head"><h3>서비스 및 매장</h3><p>{serviceNotes[service]}</p></div>
                    <div className="test-ride__store-pick">
                        <div className="test-ride__store-label">
                            <button type="button" className="test-ride__store-change" aria-haspopup="dialog" onClick={openStoreDialog}>
                                {store ? "매장 변경" : "매장 선택"}<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 3l4 4-4 4" /></svg>
                            </button>
                        </div>
                        {store ? <div className="test-ride__store-selected">
                            <i aria-hidden="true" />
                            <div><strong>{store.name}</strong>
                                <span>{[store.distance !== undefined && formatStoreDistance(store.distance), `${service} 가능`].filter(Boolean).join(" · ")}</span></div>
                        </div> : <p className="test-ride__store-empty">예약할 매장을 선택해 주세요.</p>}
                    </div>
                </article>
                <article className="test-ride__card test-ride__card--date">
                    <h3>날짜 선택</h3>
                    <div className="test-ride__month">
                        <b>{month.getFullYear()}년 {month.getMonth() + 1}월</b>
                        <div>
                            <button type="button" aria-label="이전 달" disabled={month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()}
                                onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 5l-5 5 5 5" /></svg></button>
                            <button type="button" aria-label="다음 달" onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}>
                                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 5l5 5-5 5" /></svg></button>
                        </div>
                    </div>
                    <div className="test-ride__calendar">
                        {weekdays.map(d => <span key={d} className="test-ride__weekday">{d}</span>)}
                        {calendarCells.map((cell) => {
                            const d = cell.getDate();
                            if (cell.getMonth() !== month.getMonth()) return <span key={cell.getTime()} className="test-ride__day" data-outside="true">{d}</span>;
                            const isToday = cell.getTime() === today.getTime();
                            const blocked = cell < today || demoUnavailableDays.has(d);
                            return <button key={cell.getTime()} type="button" className="test-ride__day" disabled={blocked} data-today={isToday}
                                title={demoUnavailableDays.has(d) ? "예약 불가 (예시)" : undefined} aria-pressed={date === dateKey(d)}
                                aria-label={`${month.getMonth() + 1}월 ${d}일${isToday ? " 오늘" : ""}${blocked ? " 예약 불가" : ""}`}
                                onClick={() => { setDate(dateKey(d)); setTime(""); }}>{d}</button>;
                        })}
                    </div>
                    <div className="test-ride__legend" aria-hidden="true">
                        <span><i className="selected" />선택</span><span><i className="today" />오늘</span><span><s>1</s>예약 불가</span>
                    </div>
                </article>
                <article className="test-ride__card test-ride__card--time">
                    <h3>시간 선택</h3>
                    <p>{dateLabel || "날짜를 먼저 선택해 주세요."}</p>
                    <div className="test-ride__times">{openTimes.map(t => <button key={t} type="button" disabled={!date} aria-pressed={time === t} onClick={() => setTime(t)}>{t}</button>)}</div>
                    <small className="test-ride__time-note">{service === "시승 + 피팅" ? "두 서비스를 연달아 받을 수 있는 시작 시간이에요." : "예약할 수 있는 시작 시간이에요."}</small>
                </article>
            </div>
            <TestRideStoreDialog open={storeDialog} onClose={() => setStoreDialog(false)}
                stores={availableStores} currentId={storeId} onConfirm={selectStore} />
        </section>}
        {step===2&&<section className="test-ride__booker">
            <div className="test-ride__intro"><h2>예약자 정보</h2><p>방문 정보를 확인하고 예약을 완료해 주세요.</p></div>
            <div className="test-ride__form">
                <div className="test-ride__basic">
                    {account !== "member" ? <div className="test-ride__login">
                        <h3>로그인하고 시승을 예약하세요</h3>
                        <p>선택한 매장과 일정은 로그인 후 이어서 확인할 수 있어요.</p>
                        {account === "unavailable" && <p role="alert">로그인 상태를 확인하지 못했어요. 로그인 화면에서 다시 시도해 주세요.</p>}
                    </div> : <>
                    <div className="test-ride__basic-heading"><h3>기본 정보</h3><small><em aria-hidden="true">*</em> 필수 입력</small></div>
                    <div className="test-ride__identity">
                        <label><span>이름<em aria-hidden="true">*</em></span><input required autoComplete="name" maxLength={100} placeholder="홍길동" value={name} onChange={e=>setName(e.target.value)} /></label>
                        <label><span>연락처<em aria-hidden="true">*</em></span><PhoneInput required autoComplete="tel" placeholder="010-0000-0000" value={phone} aria-invalid={!!phone&&!phoneValid} onValueChange={setPhone} />
                            {phone&&!phoneValid?<small className="test-ride__error" role="alert">연락처 번호를 확인해 주세요.</small>:<small>'-' 없이 숫자만 입력해 주세요.</small>}</label>
                    </div>
                    <label className="test-ride__request"><span>요청 사항<small>(선택)</small></span><textarea maxLength={1000} value={memo} onChange={e=>setMemo(e.target.value)} rows={4} placeholder="매장에 전달할 내용을 입력해 주세요."/></label>
                    <p className="test-ride__form-note">예약 내역은 마이페이지의 시승·피팅 예약 내역에서 확인할 수 있어요.</p>
                    </>}
                </div>
                <aside className="test-ride__summary">
                    <h3>예약 요약</h3>
                    {summary}
                    {saveError && <p className="test-ride__error" role="alert">{saveError}</p>}
                    <div className="test-ride__actions"><button type="button" disabled={saving} onClick={()=>setStep(s=>s-1)}>뒤로가기</button>
                    {account === "member" ? <button type="button" className="primary" disabled={!ready || saving} onClick={advance}>{saving ? "예약 저장 중…" : "예약하기"}</button>
                        : <button type="button" className="primary" disabled={account === "checking"} onClick={goToLogin}>로그인하고 예약하기</button>}</div>
                </aside>
            </div></section>}
        {step !== 2 && <div className="test-ride__footer" data-plain={step === 1}>
            {step === 0 && <p className="test-ride__selection"><span>선택 내역</span><strong data-filled={selection.length > 0}>{selection.length ? selection.map((part, i) => <Fragment key={i}>{i > 0 && " · "}
                {part === "사이즈 미선택" ? <span className="test-ride__selection-pending">{part}</span> : part}</Fragment>) : "모델과 사이즈를 선택해 주세요."}</strong></p>}
            <div className="test-ride__actions">
                {step > 0 ? <button type="button" onClick={() => setStep(s => s - 1)}>뒤로가기</button> : <Link to="/dealers">뒤로가기</Link>}
                <button type="button" className="primary" disabled={!ready} onClick={advance}>다음</button>
            </div>
        </div>}
        </>}
    </main>;
};
