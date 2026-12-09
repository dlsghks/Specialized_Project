import { useState } from "react";

export function DealerDetails({ address, phone, services }: {
    address: string;
    phone?: string;
    services: readonly string[];
}) {
    const [tab, setTab] = useState<"info" | "inventory">("info");

    return <>
        <div className="dealer-finder__filters" role="group" aria-label="매장 상세">
            <button type="button" aria-pressed={tab === "info"} onClick={() => setTab("info")}>기본 정보</button>
            <button type="button" aria-pressed={tab === "inventory"} onClick={() => setTab("inventory")}>상품 재고</button>
        </div>
        {tab === "info" ? <dl>
            <div><dt>주소</dt><dd>{address || "매장 주소 확인"}</dd></div>
            <div><dt>연락처</dt><dd>{phone || "매장 연락처 확인"}</dd></div>
            <div><dt>영업시간</dt><dd>매장별 영업시간 확인</dd></div>
            <div><dt>이용 가능</dt><dd>{services.length ? services.join(" · ") : "매장에 문의해 주세요."}</dd></div>
        </dl> : <p className="dealer-finder__note">매장별 실시간 재고는 매장에 문의해 주세요.</p>}
    </>;
}
