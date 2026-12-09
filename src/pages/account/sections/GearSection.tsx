import { Pencil } from "lucide-react";
import type { AccountEntry } from "../../../data/accountActivity";
import { accountFields } from "../../../data/accountSections";
import { products } from "../../../data/products";
import { Empty, FieldList, Photo } from "./SectionUI";
import { path } from "./sectionNavigation";
import type { EditEntry } from "./sectionTypes";

export function GearSection({ gear, edit, serials = false }: { gear: AccountEntry[]; edit: EditEntry; serials?: boolean }) {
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
