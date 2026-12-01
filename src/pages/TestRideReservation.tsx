import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { bikes } from "../data/products";
import "../styles/pages/TestRideReservation.scss";

const models = bikes.filter(b => b.id === "roubaix-sl8-comp" || b.id === "4293534");
const steps = ["모델 · 사이즈 선택", "매장 · 일정 선택", "예약자 정보"];
const times = ["10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
export const TestRideReservation = () => {
    const location = useLocation();
    const store = location.state?.store as {name:string;address:string} | undefined;
    const [step,setStep] = useState(0);
    const [model,setModel] = useState("");
    const [size,setSize] = useState("");
    const [date,setDate] = useState("");
    const [time,setTime] = useState("");
    const [name,setName] = useState("");
    const [phone,setPhone] = useState("");
    const [email,setEmail] = useState("");
    const [memo,setMemo] = useState("");
    const [consent,setConsent] = useState(false);
    const [month,setMonth] = useState(() => new Date(new Date().getFullYear(),new Date().getMonth(),1));
    const bike = models.find(b => b.id === model);
    const sizes = bike?.page?.sizes ?? [];
    const today = new Date(); today.setHours(0,0,0,0);
    const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    const dateKey = (d:number) => [month.getFullYear(),String(month.getMonth()+1).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
    const ready = step===0 ? !!model&&!!size : step===1 ? !!store&&!!date&&!!time : !!name.trim()&&/^[0-9+() -]{9,20}$/.test(phone)&&/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)&&consent;
    const advance = () => { if(ready){setStep(s=>s+1);window.scrollTo(0,0);} };
    const summary = <dl><div><dt>예약 유형</dt><dd>시승 + 피팅</dd></div><div><dt>모델</dt><dd>{bike?.name ?? "미선택"}</dd></div><div><dt>사이즈</dt><dd>{size || "미선택"}</dd></div><div><dt>매장</dt><dd>{store?.name ?? "미선택"}</dd></div><div><dt>일정</dt><dd>{date} {time}</dd></div></dl>;
    return <main className="test-ride"><Link to="/dealers" className="test-ride__back">‹ 대리점 찾기</Link><header><h1>TEST RIDE BOOKING</h1><p>시승 + 피팅 예약</p></header>
        <ol className="test-ride__steps">{steps.map((label,i)=><li key={label} data-active={step===i} data-done={step>i}><b>{step>i?"✓":i+1}</b>{label}</li>)}</ol>
        {step===0&&<section><h2>모델 · 사이즈 선택</h2><p>시승할 모델과 사이즈를 선택해 주세요.</p><h3>모델 선택</h3><div className="test-ride__models">{models.map(b=><button key={b.id} type="button" aria-pressed={model===b.id} onClick={()=>{setModel(b.id);setSize("");}}><img src={b.image} alt=""/><strong>{b.name}</strong><span>{model===b.id?"●":"○"}</span></button>)}</div><h3>사이즈 선택</h3><div className="test-ride__sizes">{sizes.map(s=><button key={s.value} type="button" disabled={s.available===false} aria-pressed={size===String(s.value)} onClick={()=>setSize(String(s.value))}>{s.value}</button>)}</div>{!bike&&<p>먼저 모델을 선택해 주세요.</p>}</section>}
        {step===1&&<section><h2>매장 · 일정 선택</h2><p>방문할 매장과 시승 일정을 선택해 주세요.</p><div className="test-ride__schedule"><article><h3>매장 선택</h3>{store?<><strong>{store.name}</strong><p>{store.address}</p></>:<Link to="/dealers">매장 검색하기</Link>}<Link to="/dealers">매장 변경</Link></article><article><h3>날짜 선택</h3><div className="test-ride__month"><button type="button" disabled={month.getFullYear()===today.getFullYear()&&month.getMonth()===today.getMonth()} onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><b>{month.getFullYear()}년 {month.getMonth()+1}월</b><button type="button" onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div><div className="test-ride__calendar">{["일","월","화","수","목","금","토"].map(d=><span key={d}>{d}</span>)}{Array.from({length:month.getDay()},(_,i)=><span key={"empty"+i}/>)}{Array.from({length:days},(_,i)=>i+1).map(d=><button key={d} type="button" disabled={new Date(month.getFullYear(),month.getMonth(),d)<today} aria-pressed={date===dateKey(d)} onClick={()=>{setDate(dateKey(d));setTime("");}}>{d}</button>)}</div></article><article><h3>시간 선택</h3><div className="test-ride__times">{times.map(t=><button key={t} type="button" disabled={!date} aria-pressed={time===t} onClick={()=>setTime(t)}>{t}</button>)}</div><small>예시 예약 시간입니다. 실제 매장 예약 가능 여부와 무관합니다.</small></article></div></section>}
        {step===2&&<section><h2>예약자 정보</h2><p>예약에 필요한 정보를 입력해 주세요.</p><div className="test-ride__form"><div><label>이름<input required value={name} onChange={e=>setName(e.target.value)} /></label><label>연락처<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} /></label><label>이메일<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} /></label><label>요청 사항<textarea value={memo} onChange={e=>setMemo(e.target.value)} rows={4}/></label><label className="test-ride__consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> 가상 예약임을 확인했습니다.</label></div><aside><h3>예약 정보</h3>{summary}</aside></div></section>}
        {step===3?<section className="test-ride__complete"><b>✓</b><h2>시승 + 피팅 예약이 완료되었어요</h2><p>포트폴리오용 가상 예약이며 실제 매장에 전송되지 않습니다.</p>{summary}<div className="test-ride__actions"><Link to="/dealers">매장 찾기로 돌아가기</Link><Link className="primary" to="/">홈으로 돌아가기</Link></div></section>:<div className="test-ride__actions">{step>0?<button onClick={()=>setStep(s=>s-1)}>이전</button>:<Link to="/dealers">이전</Link>}<button className="primary" disabled={!ready} onClick={advance}>{step===2?"예약하기":"다음"}</button></div>}
    </main>;
};
