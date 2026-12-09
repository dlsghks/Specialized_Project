import type { Dispatch, SetStateAction } from "react";
import { demoBooked, demoUnavailableDays, times } from "./bookingAvailability";

export function BookingSchedule({ month, setMonth, today, date, time, storeSelected, onDateChange, onTimeChange }: {
    month: Date;
    setMonth: Dispatch<SetStateAction<Date>>;
    today: Date;
    date: string;
    time: string;
    storeSelected: boolean;
    onDateChange: (date: string) => void;
    onTimeChange: (time: string) => void;
}) {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const days = new Date(year, monthIndex + 1, 0).getDate();
    const currentMonth = year === today.getFullYear() && monthIndex === today.getMonth();
    const dateKey = (day: number) => [year, String(monthIndex + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
    const changeMonth = (offset: number) => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + offset, 1));

    return <>
        <article>
            <h3>날짜 선택</h3>
            <div className="test-ride__month"><b>{year}년 {monthIndex + 1}월</b>
                <div>
                    <button type="button" aria-label="지난달" disabled={currentMonth} onClick={() => changeMonth(-1)}>‹</button>
                    <button type="button" aria-label="다음 달" onClick={() => changeMonth(1)}>›</button>
                </div>
            </div>
            <div className="test-ride__calendar">
                {["일", "월", "화", "수", "목", "금", "토"].map((day) => <span key={day}>{day}</span>)}
                {Array.from({ length: month.getDay() }, (_, index) => <span key={`empty-${index}`} />)}
                {Array.from({ length: days }, (_, index) => {
                    const day = index + 1;
                    const target = new Date(year, monthIndex, day);
                    const unavailable = demoUnavailableDays.has(day);
                    const key = dateKey(day);
                    return <button key={day} type="button" disabled={!storeSelected || target < today || unavailable}
                        title={unavailable ? "예약 불가 (예시)" : undefined} data-unavailable={unavailable}
                        data-today={target.getTime() === today.getTime()} aria-label={key} aria-pressed={date === key}
                        onClick={() => onDateChange(key)}>{day}</button>;
                })}
            </div>
            <div className="test-ride__legend"><span><i className="selected" /> 선택</span><span><i className="today" /> 오늘</span><span><s>1</s> 예약 불가</span></div>
        </article>
        <article>
            <h3>시간 선택</h3><p>{date || (storeSelected ? "날짜를 먼저 선택해 주세요." : "매장을 먼저 선택해 주세요.")}</p>
            <div className="test-ride__times">{times.map((slot) => <button key={slot} type="button"
                disabled={!storeSelected || !date || demoBooked.has(slot)} aria-pressed={time === slot} onClick={() => onTimeChange(slot)}>
                {slot}{demoBooked.has(slot) && <small>예약 완료</small>}
            </button>)}</div>
            <small className="test-ride__time-note">시연용 예약 일정이에요. 실제 예약 가능 시간은 매장에 문의해 주세요.</small>
        </article>
    </>;
}
