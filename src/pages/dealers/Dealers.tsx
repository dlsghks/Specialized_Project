import { useSearchParams } from "react-router-dom";
import { DealerFinder } from "../../components/dealers/DealerFinder";

export function Dealers() {
    const [params] = useSearchParams();
    const store = params.get("store")?.trim().slice(0, 120) ?? "";
    const address = params.get("address")?.trim().slice(0, 200) ?? "";
    return <DealerFinder key={store} initialStore={store} initialAddress={address} />;
}
