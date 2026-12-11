import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { AccountEntry, AccountList } from "../../../data/accountActivity";
import { Empty, Featured, PhotoGrid } from "./SectionUI";
import { sortItems } from "./sectionNavigation";
import type { ConfirmRemove, RenderPage } from "./sectionTypes";

export function SavedProductsSection({ current, entries, heading, oldest, sortControl, paged, addEntry, confirmRemove }: {
    current: "wishlist" | "builds"; entries: AccountEntry[]; heading: string; oldest: boolean; sortControl: ReactNode;
    paged: RenderPage; addEntry: (entry: AccountEntry) => Promise<void>; confirmRemove: ConfirmRemove;
}) {
    const actions = (entry: AccountEntry, collection: AccountList) => <>
        {(entry.cartItem || (collection === "wishlist" && entry.productId)) && <button className="my-account__button my-account__button--dark" type="button" onClick={() => void addEntry(entry)}>장바구니 담기</button>}
        {entry.href && <Link className="my-account__button" to={entry.href} state={collection === "builds" ? { savedBuild: entry.configuration } : undefined}>{collection === "builds" ? "구성 불러오기" : "상품 보기"}</Link>}
        <button className="my-account__button" type="button" onClick={() => confirmRemove(collection, entry)}>삭제</button>
    </>;
    const items = sortItems(entries, oldest);
    return <>{sortControl}{items.length ? paged(items, 6, `${heading} 페이지`, (pageItems) => <PhotoGrid entries={pageItems} controls={(entry) => actions(entry, current)} />) : <Empty
        message={current === "wishlist" ? "위시리스트가 비어 있어요." : "저장한 3D 조합이 없어요."}
        to={current === "wishlist" ? "/products" : "/customize"} label={current === "wishlist" ? "상품 둘러보기" : "커스터마이징 시작"} />}</>;
}

export function FinderSection({ finder, addEntry }: { finder?: AccountEntry; addEntry: (entry: AccountEntry) => Promise<void> }) {
    return finder ? <>{<Featured entry={finder} section="result" label="상품 자세히 보기" />}<div className="my-account__actions"><Link className="my-account__button" to="/bike-finder?from=account-finder">다시 시작</Link>
            {finder.productId && <button className="my-account__button my-account__button--dark" type="button" onClick={() => void addEntry(finder)}>장바구니 담기</button>}</div></> : <Empty message="저장된 추천 결과가 없어요." to="/bike-finder?from=account-finder" label="자전거 찾기" />;
}

export function RecentProductsSection({ entries }: { entries: AccountEntry[] }) {
    return entries.length ? <PhotoGrid entries={entries} /> : <Empty message="최근 본 상품이 없어요." to="/products" label="상품 둘러보기" />;
}
