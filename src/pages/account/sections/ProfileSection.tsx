import type { FormEvent } from "react";
import type { AccountEntry } from "../../../data/accountActivity";
import { accountFields } from "../../../data/accountSections";
import { PhoneInput } from "../../../components/forms/PhoneInput";

export function ProfileSection({ displayName, email, profile, pending, profileFormVersion, saveProfile, onReset, onWithdraw }: {
    displayName: string; email: string; profile?: AccountEntry; pending: boolean; profileFormVersion: number;
    saveProfile: (event: FormEvent<HTMLFormElement>) => Promise<void>; onReset: () => void; onWithdraw: () => void;
}) {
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
                    <label>이메일<input type="email" value={email} readOnly /></label>
                    {accountFields.profile.slice(2).map(input)}
                    <label className="my-account__profile-check"><input name="updates" type="checkbox" defaultChecked={profile?.fields?.소식수신 === "동의"} /> 스페셜라이즈드의 소식과 제품 정보를 받겠습니다.</label>
                </div>
            </section>
            <section className="my-account__profile-panel">
                <div><h2>라이딩 스타일</h2><p>나에게 맞는 제품을 고를 때 참고할 수 있어요.</p></div>
                <div className="my-account__profile-fields">{accountFields.ridingStyle.map(input)}</div>
            </section>
            <div className="my-account__profile-actions">
                <button type="button" className="my-account__button" disabled={pending} onClick={onReset}>취소</button>
                <button type="submit" className="my-account__button my-account__button--dark" disabled={pending}>변경사항 저장</button>
            </div>
        </form>
        <section className="my-account__withdraw-entry">
            <div><h2>회원 탈퇴</h2><p>탈퇴하면 이 계정으로 더 이상 로그인할 수 없어요.</p></div>
            <button className="my-account__button my-account__button--outline" type="button" onClick={onWithdraw}>회원 탈퇴</button>
        </section>
    </>;
}
