import type { ReactNode } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import { BrowseLink } from "../../../components/ui/BrowseLink";
import type { AccountEntry } from "../../../data/accountActivity";
import { Empty, Featured, PhotoGrid } from "./SectionUI";
import { path } from "./sectionNavigation";

export function DashboardSection({ displayName, avatar, orderCount, bookingCount, wishlistCount, builds, recent, finder }: {
    displayName: string; avatar: ReactNode; orderCount: number; bookingCount: number; wishlistCount: number;
    builds: AccountEntry[]; recent: AccountEntry[]; finder?: AccountEntry;
}) {
    return <>
        <div className="my-account__summary">
            <div className="my-account__identity">{avatar}<Link to={path("profile")}>{displayName} <Pencil size={14} /></Link></div>
            {([["orders", "주문내역", orderCount, "건"], ["reservations", "시승·피팅 예약", bookingCount, "건"], ["wishlist", "위시리스트", wishlistCount, "개"], ["builds", "저장한 3D 조합", builds.length, "개"]] as const)
                .map(([id, label, count, unit]) => <Link key={id} to={path(id)}><span>{label} <ChevronRight size={12} /></span><span><strong>{count}</strong> {unit}</span></Link>)}
        </div>
        <div className="my-account__dashboard">
            <section><h2>자전거 파인더 추천</h2>{finder ? <Featured entry={finder} section="finder" label="추천 결과 다시 보기" /> :
                <Empty message="추천받은 자전거가 없어요." to="/bike-finder?from=account" label="자전거 찾기" />}</section>
            <section><h2>최근 저장한 3D 조합 <BrowseLink to={path("builds")} accessibleLabel="전체 보기: 최근 저장한 3D 조합" /></h2>
                {builds[0] ? <Featured entry={builds[0]} section="builds" label="구성 불러오기" /> : <Empty message="저장한 조합이 없어요." to="/customize" label="커스터마이징 시작" />}</section>
        </div>
        <section className="my-account__recent"><h2>최근 본 상품 <BrowseLink to={path("recent")} accessibleLabel="전체 보기: 최근 본 상품" /></h2>
            {recent.length ? <PhotoGrid entries={recent.slice(0, 4)} /> : <Empty message="최근 본 상품이 없어요." to="/products" label="상품 둘러보기" />}</section>
    </>;
}
