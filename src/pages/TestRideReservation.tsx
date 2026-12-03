import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getAccountUser, saveAccountEntry } from "../data/accountActivity";
import { bikes } from "../data/products";
import "../styles/pages/TestRideReservation.scss";

const models = bikes.filter(b => b.id === "roubaix-sl8-comp" || b.id === "4293534");
const steps = ["모델 · 사이즈 선택", "매장 · 일정 선택", "예약자 정보"];
const times = ["10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
function formatPhone(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7)].filter(Boolean).join("-");
}
const demoUnavailableDays = new Set([7, 14, 21]);
const demoBooked = new Set(["11:00", "15:00"]);
const demoSoldOut: Record<string, string[]> = { "4293534": ["58"], "roubaix-sl8-comp": ["44"] };
export const TestRideReservation = () => {
    const location = useLocation();
    const store = location.state?.store as {name:string;address:string} | undefined;
    const [service,setService] = useState("시승 + 피팅");
    const [showConfirmation,setShowConfirmation] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { if (showConfirmation && !dialog.current?.open) dialog.current?.showModal(); }, [showConfirmation]);
    const [step,setStep] = useState(0);
    const [model,setModel] = useState("");
    const [size,setSize] = useState("");
    const [date,setDate] = useState("");
    const [time,setTime] = useState("");
    const [name,setName] = useState("");
    const [phone,setPhone] = useState("");
    const [memo,setMemo] = useState("");
    const [consent,setConsent] = useState(false);
    const [month,setMonth] = useState(() => new Date(new Date().getFullYear(),new Date().getMonth(),1));
    const bike = models.find(b => b.id === model);
    const sizes = (bike?.page?.sizes ?? bike?.filters?.["사이즈"]?.map(value => ({value, available:true})) ?? []).map(s => ({...s, available: s.available !== false && !demoSoldOut[model]?.includes(String(s.value))}));
    const today = new Date(); today.setHours(0,0,0,0);
    const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    const dateKey = (d:number) => [month.getFullYear(),String(month.getMonth()+1).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
    const phoneValid = /^\d{3}-\d{4}-\d{4}$/.test(phone);
    const ready = step===0 ? !!model && sizes.some(s=>String(s.value)===size && s.available) : step===1 ? !!store&&!!date&&!!time&&!demoUnavailableDays.has(Number(date.slice(-2)))&&!demoBooked.has(time) : !!name.trim()&&phoneValid&&consent;
    const bookingSaved = useRef(false);
    const [saveError, setSaveError] = useState("");
    const advance = async () => {
        if (!ready) return;
        if (step !== 2) {
            setStep((current) => current + 1);
            window.scrollTo(0, 0);
            return;
        }
        if (bookingSaved.current || !bike || !store) return;
        bookingSaved.current = true;
        setSaveError("");
        try {
            const user = await getAccountUser().catch(() => null);
            if (user) saveAccountEntry(user.uid, "bookings", {
                id: crypto.randomUUID(), title: bike.name, image: bike.image,
                date, status: "예정", details: `${service} · 사이즈 ${size}`, fields: { 매장: store.name, 시간: time },
            });
            setShowConfirmation(true);
        } catch {
            bookingSaved.current = false;
            setSaveError("예약 내역을 저장하지 못했어요. 다시 시도해 주세요.");
        }
    };
    const summary = <dl><div><dt>예약 유형</dt><dd>{service}</dd></div><div><dt>모델</dt><dd>{bike?.name ?? "미선택"}</dd></div><div><dt>사이즈</dt><dd>{size || "미선택"}</dd></div><div><dt>매장</dt><dd>{store?.name ?? "미선택"}</dd></div><div><dt>일정</dt><dd>{date} {time}</dd></div></dl>;
    return <main className="test-ride"><Link to="/dealers" className="test-ride__back">‹ 대리점 찾기</Link><header><h1>TEST RIDE BOOKING</h1><p>시승 + 피팅 예약</p></header>
        <ol className="test-ride__steps">{steps.map((label,i)=><li key={label} data-active={step===i} data-done={step>i}><b>{step>i?"✓":i+1}</b>{label}</li>)}</ol>
        {step===0&&<section><h2>모델 · 사이즈 선택</h2><p>시승할 모델과 사이즈를 선택해 주세요.</p><h3>모델 선택</h3><div className="test-ride__models">{models.map(b=><button key={b.id} type="button" aria-pressed={model===b.id} onClick={()=>{setModel(b.id);setSize("");}}><img src={b.image} alt=""/><strong>{b.name}</strong><span>{model===b.id?"●":"○"}</span></button>)}</div><h3>사이즈 선택</h3><div className="test-ride__sizes">{sizes.map(s=><button key={s.value} type="button" disabled={s.available===false} aria-pressed={size===String(s.value)} onClick={()=>setSize(String(s.value))}>{s.value}{!s.available&&<small className="test-ride__soldout">품절</small>}</button>)}</div>{bike&&<small className="test-ride__demo-note">일부 사이즈의 품절 상태는 시연용 예시입니다.</small>}{!bike&&<p>먼저 모델을 선택해 주세요.</p>}</section>}
        {step===1&&<section><h2>매장 · 일정 선택</h2><p>{bike?.name} · 사이즈 {size}</p><div className="test-ride__schedule"><article><h3>서비스 및 매장</h3><div className="test-ride__services">{["시승","피팅","시승 + 피팅"].map(v=><button type="button" key={v} aria-pressed={service===v} onClick={()=>{setService(v);setTime("");}}>{v}</button>)}</div><p className="test-ride__demo-note">선택한 서비스를 받을 매장입니다.</p>{store?<div className="test-ride__store"><span>●</span><div><strong>{store.name}</strong><p>{store.address}</p></div></div>:<Link to="/dealers">매장 검색하기</Link>}<Link to="/dealers">매장 변경</Link></article><article><h3>날짜 선택</h3><div className="test-ride__month"><b>{month.getFullYear()}년 {month.getMonth()+1}월</b><div><button type="button" disabled={month.getFullYear()===today.getFullYear()&&month.getMonth()===today.getMonth()} onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><button type="button" onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div></div><div className="test-ride__calendar">{["일","월","화","수","목","금","토"].map(d=><span key={d}>{d}</span>)}{Array.from({length:month.getDay()},(_,i)=><span key={"empty"+i}/>)}{Array.from({length:days},(_,i)=>i+1).map(d=><button key={d} type="button" disabled={new Date(month.getFullYear(),month.getMonth(),d)<today || demoUnavailableDays.has(d)} title={demoUnavailableDays.has(d)?"예약 불가 (예시)":undefined} data-unavailable={demoUnavailableDays.has(d)} data-today={new Date(month.getFullYear(),month.getMonth(),d).getTime()===today.getTime()} aria-pressed={date===dateKey(d)} onClick={()=>{setDate(dateKey(d));setTime("");}}>{d}</button>)}</div><div className="test-ride__legend"><span><i className="selected"/> 선택</span><span><i className="today"/> 오늘</span><span><s>1</s> 예약 불가</span></div></article><article><h3>시간 선택</h3><p>{date || "날짜를 먼저 선택해 주세요."}</p><div className="test-ride__times">{times.map(t=><button key={t} type="button" disabled={!date||demoBooked.has(t)} aria-pressed={time===t} onClick={()=>setTime(t)}>{t}{demoBooked.has(t)&&<small>예약 완료</small>}</button>)}</div><small className="test-ride__time-note">예시 예약 날짜 및 시간입니다. 실제 매장 예약 가능 여부와 무관합니다.</small></article></div></section>}
        {step===2&&<section><h2>예약자 정보</h2><p>방문 정보를 확인하고 예약을 완료해 주세요.</p>
            <div className="test-ride__form">
                <div className="test-ride__basic">
                    <div className="test-ride__basic-heading"><h3>기본 정보</h3><small><em>*</em> 필수 입력</small></div>
                    <div className="test-ride__identity">
                        <label><span>이름 <em>*</em></span><input required autoComplete="name" placeholder="홍길동" value={name} onChange={e=>setName(e.target.value)} /></label>
                        <label><span>연락처 <em>*</em></span><input required type="tel" autoComplete="tel" inputMode="numeric" maxLength={13} placeholder="010-0000-0000" value={phone} aria-invalid={!!phone&&!phoneValid} onChange={e=>setPhone(formatPhone(e.target.value))} />{phone&&!phoneValid?<small className="test-ride__error" role="alert">연락처 숫자 11자리를 입력해 주세요.</small>:<small>숫자만 입력하면 하이픈(-)이 자동으로 추가됩니다.</small>}</label>
                    </div>
                    <div className="test-ride__request"><label><span>요청 사항 <small>(선택)</small></span><textarea value={memo} onChange={e=>setMemo(e.target.value)} rows={4} placeholder="매장에 전달할 내용을 입력해 주세요."/></label></div>
                    <label className="test-ride__consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> 가상 예약임을 확인했습니다.</label>
                    <p className="test-ride__form-note">예약 완료 후 예약 확인하기에서 선택한 예약 정보를 확인할 수 있어요.</p>
                </div>
                <aside><h3>예약 요약</h3>{summary}{saveError && <p role="alert">{saveError}</p>}<div className="test-ride__actions"><button type="button" onClick={()=>setStep(s=>s-1)}>뒤로가기</button><button type="button" className="primary" disabled={!ready} onClick={advance}>예약하기</button></div></aside>
            </div></section>}
        {step===3?<section className="test-ride__complete"><b>✓</b><h2>{service} 예약 내역</h2><p>포트폴리오용 가상 예약이며 실제 매장에 전송되지 않습니다.</p>{summary}<div className="test-ride__actions"><Link to="/dealers">매장 찾기로 돌아가기</Link><Link className="primary" to="/">홈으로 돌아가기</Link></div></section>:step!==2&&<div className="test-ride__actions">{step>0?<button onClick={()=>setStep(s=>s-1)}>이전</button>:<Link to="/dealers">이전</Link>}<button className="primary" disabled={!ready} onClick={advance}>{step===2?"예약하기":"다음"}</button></div>}
        <dialog ref={dialog} className="test-ride__dialog" onCancel={e=>e.preventDefault()} aria-labelledby="reservation-complete-title">
            <span className="test-ride__check">✓</span><h2 id="reservation-complete-title">예약이 완료되었어요</h2><p>시연용 가상 예약이 완료되었습니다. 실제 매장에 전송되지 않습니다.</p>
            <div className="test-ride__actions"><button type="button" className="primary" onClick={()=>{dialog.current?.close();setShowConfirmation(false);setStep(3);window.scrollTo(0,0);}}>예약 확인하기</button><Link to="/">메인메뉴로 돌아가기</Link></div>
        </dialog>
    </main>;
};
