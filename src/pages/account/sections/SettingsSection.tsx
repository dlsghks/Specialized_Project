import { saveAccountEntry, type AccountEntry } from "../../../data/accountActivity";
import { formatContactPhone } from "../../../utils/contactPhone";
import { Empty, FieldList } from "./SectionUI";
import type { ConfirmRemove, EditEntry } from "./sectionTypes";

export function SettingsSection({ entries, name, title, fields, uid, edit, report, confirmRemove }: {
    entries: AccountEntry[]; name: "addresses" | "payments"; title: string; fields: readonly string[];
    uid: string; edit: EditEntry; report: (message: string) => void; confirmRemove: ConfirmRemove;
}) {
    return <>
        <div className="my-account__toolbar"><button className="my-account__button" type="button" onClick={() => edit(title, name, fields)}>{title}</button></div>
        {name === "payments" && <p className="my-account__muted">시연용 결제 수단은 선택한 카드사, 신용·체크 구분과 테스트 번호의 끝 4자리만 저장해요.</p>}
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
