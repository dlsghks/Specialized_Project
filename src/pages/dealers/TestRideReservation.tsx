import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getAccountUser, readAccountList } from "../../data/accountActivity";
import { saveAccountBooking } from "../../data/accountBookings";
import { PhoneInput } from "../../components/forms/PhoneInput";
import { isContactPhone } from "../../utils/contactPhone";
import { testRideServices, testRideStores, type TestRideService } from "../../data/testRideStores";
import { dealerDistanceMeters, formatDealerDistance } from "../../utils/dealerDistance";
import { bikes } from "../../data/products";
import "../../styles/pages/TestRideReservation.scss";

const models = bikes.filter(b => b.id === "roubaix-sl8-comp" || b.id === "4293534");
const steps = ["모델 · 사이즈 선택", "매장 선택", "날짜 · 시간 선택", "예약자 정보"];
const times = ["10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const demoUnavailableDays = new Set([7, 14, 21]);
const demoBooked = new Set(["11:00", "15:00"]);
const demoSoldOut: Record<string, string[]> = { "4293534": ["58"], "roubaix-sl8-comp": ["44"] };
const dateKeyFor = (date: Date) => [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0"),
].join("-");

type BookingDraft = {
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
    const preferredStore: string | undefined = location.state?.store?.name;
    const storeKey = (name: string) => name.normalize("NFKC").replace(/\s+/g, "").replace(/^스페셜라이즈드/, "");
    const preferredId = preferredStore ? testRideStores.find((entry) => storeKey(entry.name) === storeKey(preferredStore))?.id : undefined;
    const requestedModel = new URLSearchParams(location.search).get("model");
    const [service, setService] = useState<TestRideService>(draft?.service ?? "시승 + 피팅");
    const [storeId, setStoreId] = useState(draft?.storeId ?? "");
    const [coordinates, setCoordinates] = useState<GeolocationCoordinates>();
    const [locationStatus, setLocationStatus] = useState("");
    const [locating, setLocating] = useState(false);
    const [showConfirmation,setShowConfirmation] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { if (showConfirmation && !dialog.current?.open) dialog.current?.showModal(); }, [showConfirmation]);
    const aiModel = models.find(({ id }) => id === requestedModel);
    const [step,setStep] = useState(draft ? 3 : aiModel ? 1 : 0);
    const [model,setModel] = useState(() => models.find(({ id }) => id === (draft?.model ?? requestedModel))?.id ?? "");
    const [size,setSize] = useState(draft?.size ?? "");
    const [date,setDate] = useState(draft?.date ?? "");
    const [time,setTime] = useState(draft?.time ?? "");
    const [name,setName] = useState("");
    const [phone,setPhone] = useState("");
    const [memo,setMemo] = useState("");
    const [consent,setConsent] = useState(false);
    const [month,setMonth] = useState(() => draft?.date ? new Date(`${draft.date.slice(0, 7)}-01T00:00:00`) : new Date(new Date().getFullYear(),new Date().getMonth(),1));
    const bike = models.find(b => b.id === model);
    const sizes = (bike?.page?.sizes ?? bike?.filters?.["사이즈"]?.map(value => ({value, available:true})) ?? []).map(s => ({...s, available: s.available !== false && !demoSoldOut[model]?.includes(String(s.value))}));
    const availableStores = testRideStores
        .filter((entry) => entry.models.includes(model) && entry.services.includes(service))
        .map((entry) => ({ ...entry, distance: coordinates ? dealerDistanceMeters(coordinates, entry) : undefined }))
        .sort((a, b) => coordinates ? (a.distance ?? Infinity) - (b.distance ?? Infinity)
            : Number(b.id === preferredId) - Number(a.id === preferredId));
    const store = availableStores.find(({ id }) => id === storeId);

    const findNearby = () => {
        if (!navigator.geolocation) { setLocationStatus("이 브라우저는 위치 정보를 지원하지 않아요."); return; }
        setLocating(true);
        setLocationStatus("현재 위치를 확인하고 있어요.");
        navigator.geolocation.getCurrentPosition(({ coords }) => {
            setCoordinates(coords);
            setLocationStatus("현재 위치 기준으로 가까운 매장부터 표시합니다.");
            setLocating(false);
        }, () => {
            setLocationStatus("위치를 확인하지 못했어요. 브라우저의 위치 권한을 확인하거나 목록에서 매장을 선택해 주세요.");
            setLocating(false);
        }, { timeout: 10000 });
    };

    const resetSchedule = () => { setDate(""); setTime(""); };
    const selectStore = (id: string) => {
        if (id !== storeId) { setStoreId(id); resetSchedule(); }
    };

    const today = new Date(); today.setHours(0,0,0,0);
    const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    const dateKey = (d:number) => [month.getFullYear(),String(month.getMonth()+1).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
    const phoneValid = isContactPhone(phone);
    const validModel = Boolean(bike && sizes.some((entry) => String(entry.value) === size && entry.available));
    const validSchedule = Boolean(store && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= dateKeyFor(today) &&
        times.includes(time) && !demoUnavailableDays.has(Number(date.slice(-2))) && !demoBooked.has(time));
    const ready = [validModel, Boolean(store) && validModel, validSchedule, validModel && validSchedule && Boolean(name.trim()) && phoneValid && consent][step];
    const bookingSaved = useRef(false);
    const bookingId = useRef<string | undefined>(undefined);
    const [saving, setSaving] = useState(false);
    const [confirmedId, setConfirmedId] = useState("");
    const goToLogin = () => navigate("/login", {
        state: { returnTo: "/dealers/reserve", bookingDraft: { model, size, service, storeId, date, time } satisfies BookingDraft },
    });
    const [saveError, setSaveError] = useState("");
    const fillMemberInfo = async () => {
        setSaveError("");
        try {
            const user = await getAccountUser();
            if (!user) return;
            const fields = readAccountList(user.uid, "profile")[0]?.fields;
            setName((current) => fields?.이름 || user.displayName || current);
            setPhone((current) => fields?.연락처 || user.phoneNumber || current);
            if (!(fields?.연락처 || user.phoneNumber)) setSaveError("저장된 연락처가 없어요. 연락처를 직접 입력해 주세요.");
        } catch {
            setSaveError("회원 정보를 불러오지 못했어요. 직접 입력해 주세요.");
        }
    };
    const advance = async () => {
        if (!ready) return;
        if (step !== 3) {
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
            const id = bookingId.current ??= `TR-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
            await saveAccountBooking(user.uid, {
                id, title: bike.name, image: bike.image,
                date, status: "예정", details: `${service} · 사이즈 ${size}`,
                fields: { 매장: store.name, 시간: time },
            });
            setConfirmedId(id);
            setShowConfirmation(true);
        } catch {
            bookingSaved.current = false;
            setSaveError("예약 내역을 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            setSaving(false);
        }
    };
    const summary = <dl><div><dt>예약 유형</dt><dd>{service}</dd></div><div><dt>모델</dt><dd>{bike?.name ?? "미선택"}</dd></div><div><dt>사이즈</dt><dd>{size || "미선택"}</dd></div><div><dt>매장</dt><dd>{store?.name ?? "미선택"}</dd></div><div><dt>일정</dt><dd>{date} {time}</dd></div></dl>;
    return <main className="test-ride"><Link to="/dealers" className="test-ride__back">‹ 대리점 찾기</Link><header><h1>TEST RIDE BOOKING</h1><p>시승 + 피팅 예약</p></header>
        <ol className="test-ride__steps">{steps.map((label,i)=><li key={label} aria-current={step===i ? "step" : undefined} data-active={step===i} data-done={step>i}><b>{step>i?"✓":i+1}</b>{label}</li>)}</ol>
        {step===0&&<section><h2>모델 · 사이즈 선택</h2><p>{requestedModel && !aiModel ? "추천 모델의 시승 일정이 등록되지 않았어요. 예약 가능한 다른 모델을 선택해 주세요." : "시승할 모델과 사이즈를 선택해 주세요."}</p><h3>모델 선택</h3><div className="test-ride__models">{models.map(b=><button key={b.id} type="button" aria-pressed={model===b.id} onClick={()=>{if (model !== b.id) { setModel(b.id); setSize(""); selectStore(""); }}}><img src={b.image} alt=""/><strong>{b.name}</strong><span>{model===b.id?"●":"○"}</span></button>)}</div><h3>사이즈 선택</h3><div className="test-ride__sizes">{sizes.map(s=><button key={s.value} type="button" disabled={s.available===false} aria-pressed={size===String(s.value)} onClick={()=>{ if (size !== String(s.value)) { setSize(String(s.value)); selectStore(""); } }}>{s.value}{!s.available&&<small className="test-ride__soldout">품절</small>}</button>)}</div>{bike&&<small className="test-ride__demo-note">일부 사이즈의 품절 상태는 시연용 예시입니다.</small>}{!bike&&<p>먼저 모델을 선택해 주세요.</p>}</section>}
        {step === 1 && <section>
            <h2>시승 가능 매장 선택</h2>
            <p>{bike?.name}{size ? ` · 사이즈 ${size}` : ""}</p>
            {preferredStore && preferredId && !availableStores.some(({ id }) => id === preferredId) && <p>선택한 모델은 {preferredStore}에 시승 가능 일정이 등록되지 않았어요.</p>}
            <div className="test-ride__store-toolbar">
                <div className="test-ride__services" aria-label="예약 서비스">{testRideServices.map((value) =>
                    <button type="button" key={value} aria-pressed={service === value} onClick={() => {
                        if (service !== value) { setService(value); selectStore(""); }
                    }}>{value}</button>
                )}</div>
                <button type="button" disabled={locating} onClick={findNearby}>내 주변 매장 찾기</button>
            </div>
            <p className="test-ride__demo-note">시연용 매장과 모델별 예약 가능 예시입니다.</p>
            {locationStatus && <p role="status">{locationStatus}</p>}
            {availableStores.length ? <ul className="test-ride__available-stores" aria-label="예약 가능 매장">
                {availableStores.map((entry) => <li key={entry.id}>
                    <button type="button" aria-pressed={storeId === entry.id} onClick={() => selectStore(entry.id)}>
                        <strong>{entry.name}</strong>
                        <span>{entry.address}</span>
                        {entry.distance !== undefined && <small>직선거리 약 {formatDealerDistance(entry.distance)}</small>}
                    </button>
                </li>)}
            </ul> : <p>이 모델과 서비스로 예약할 수 있는 매장이 없어요. 서비스를 바꾸거나 다른 모델을 선택해 주세요.</p>}
            {store && aiModel && <div className="test-ride__store-sizes">
                <h3>시승 사이즈</h3>
                <div className="test-ride__sizes">{sizes.map(({ value, available }) =>
                    <button type="button" key={value} disabled={!available} aria-pressed={size === String(value)}
                        onClick={() => { setSize(String(value)); resetSchedule(); }}>{value}{!available && <small className="test-ride__soldout">품절</small>}</button>
                )}</div>
            </div>}
        </section>}
        {step===2&&<section><h2>날짜 · 시간 선택</h2><p>{store?.name} · {bike?.name} · 사이즈 {size}</p><div className="test-ride__schedule test-ride__schedule--dates"><article><h3>날짜 선택</h3><div className="test-ride__month"><b>{month.getFullYear()}년 {month.getMonth()+1}월</b><div><button type="button" disabled={month.getFullYear()===today.getFullYear()&&month.getMonth()===today.getMonth()} onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><button type="button" onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div></div><div className="test-ride__calendar">{["일","월","화","수","목","금","토"].map(d=><span key={d}>{d}</span>)}{Array.from({length:month.getDay()},(_,i)=><span key={"empty"+i}/>)}{Array.from({length:days},(_,i)=>i+1).map(d=><button key={d} type="button" disabled={new Date(month.getFullYear(),month.getMonth(),d)<today || demoUnavailableDays.has(d)} title={demoUnavailableDays.has(d)?"예약 불가 (예시)":undefined} data-unavailable={demoUnavailableDays.has(d)} data-today={new Date(month.getFullYear(),month.getMonth(),d).getTime()===today.getTime()} aria-pressed={date===dateKey(d)} onClick={()=>{setDate(dateKey(d));setTime("");}}>{d}</button>)}</div><div className="test-ride__legend"><span><i className="selected"/> 선택</span><span><i className="today"/> 오늘</span><span><s>1</s> 예약 불가</span></div></article><article><h3>시간 선택</h3><p>{date || "날짜를 먼저 선택해 주세요."}</p><div className="test-ride__times">{times.map(t=><button key={t} type="button" disabled={!date||demoBooked.has(t)} aria-pressed={time===t} onClick={()=>setTime(t)}>{t}{demoBooked.has(t)&&<small>예약 완료</small>}</button>)}</div><small className="test-ride__time-note">예시 예약 날짜 및 시간입니다. 실제 매장 예약 가능 여부와 무관합니다.</small></article></div></section>}
        {step===3&&<section><h2>예약자 정보</h2><p>방문 정보를 확인하고 예약을 완료해 주세요.</p>
            <div className="test-ride__form">
                <div className="test-ride__basic">
                    {account !== "member" ? <div className="test-ride__login">
                        <h3>로그인하고 시승을 예약하세요</h3>
                        <p>선택한 매장과 일정은 로그인 후 이어서 확인할 수 있어요.</p>
                        {account === "unavailable" && <p role="alert">로그인 상태를 확인하지 못했어요. 로그인 화면에서 다시 시도해 주세요.</p>}
                    </div> : <>
                    <div className="test-ride__basic-heading"><h3>기본 정보</h3><small><em>*</em> 필수 입력</small></div>
                    <button className="test-ride__member-info" type="button" disabled={saving}
                        onClick={() => void fillMemberInfo()}>회원 정보 불러오기</button>
                    <div className="test-ride__identity">
                        <label><span>이름 <em>*</em></span><input required autoComplete="name" maxLength={100} placeholder="홍길동" value={name} onChange={e=>setName(e.target.value)} /></label>
                        <label><span>연락처 <em>*</em></span><PhoneInput required autoComplete="tel" placeholder="010-0000-0000" value={phone} aria-invalid={!!phone&&!phoneValid} onValueChange={setPhone} />{phone&&!phoneValid?<small className="test-ride__error" role="alert">연락처 번호를 확인해 주세요.</small>:<small>숫자만 입력하면 하이픈(-)이 자동으로 추가됩니다.</small>}</label>
                    </div>
                    <div className="test-ride__request"><label><span>요청 사항 <small>(선택)</small></span><textarea maxLength={1000} value={memo} onChange={e=>setMemo(e.target.value)} rows={4} placeholder="매장에 전달할 내용을 입력해 주세요."/></label></div>
                    <label className="test-ride__consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> 가상 예약임을 확인했습니다.</label>
                    <p className="test-ride__form-note">예약이 완료되면 마이페이지에서 확인할 수 있어요.</p>
                    </>}
                </div>
                <aside><h3>예약 요약</h3>{summary}{saveError && <p role="alert">{saveError}</p>}<div className="test-ride__actions"><button type="button" disabled={saving} onClick={()=>setStep(s=>s-1)}>뒤로가기</button>
                    {account === "member" ? <button type="button" className="primary" disabled={!ready || saving} onClick={advance}>{saving ? "예약 저장 중…" : "예약하기"}</button>
                        : <button type="button" className="primary" disabled={account === "checking"} onClick={goToLogin}>로그인하고 예약하기</button>}</div></aside>
            </div></section>}
        {step!==3&&<div className="test-ride__actions">{step>0?<button onClick={()=>setStep(s=>s-1)}>이전</button>:<Link to="/dealers">이전</Link>}<button className="primary" disabled={!ready} onClick={advance}>다음</button></div>}
        <dialog ref={dialog} className="test-ride__dialog" onCancel={e=>e.preventDefault()} aria-labelledby="reservation-complete-title">
            <span className="test-ride__check">✓</span><h2 id="reservation-complete-title">예약이 완료되었어요</h2><p>시연용 가상 예약이 완료되었습니다. 실제 매장에 전송되지 않습니다.</p>
            <p>예약번호 <strong>{confirmedId}</strong></p>
            <div className="test-ride__actions"><Link className="primary" to="/mypage?section=reservations">예약 내역 확인하기</Link><Link to="/">메인메뉴로 돌아가기</Link></div>
        </dialog>
    </main>;
};
