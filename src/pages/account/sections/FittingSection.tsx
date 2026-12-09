import { Link } from "react-router-dom";
import type { AccountEntry } from "../../../data/accountActivity";
import { accountFields } from "../../../data/accountSections";
import { FieldList } from "./SectionUI";
import type { EditEntry } from "./sectionTypes";

export function FittingSection({ entries, edit }: { entries: AccountEntry[]; edit: EditEntry }) {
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
            const entry = entries.find(({ id }) => id === key);
            return <article key={key} className="my-account__info" data-fit={key}>
                <div className="my-account__card-header"><h3>{title}</h3>
                    <button type="button" className="my-account__button" onClick={() => edit(`${title} 수정`, "fitting", fields, entry, key)}>치수 수정</button>
                </div>
                <FieldList fields={Object.fromEntries(fields.map((field) => [field, entry?.fields?.[field] ?? ""]))} />
            </article>;
        })}</div>
    </>;
}
