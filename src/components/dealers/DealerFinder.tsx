import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { DealerBookingDialog, type BookingStore } from "./DealerBookingDialog";
import { DealerMapCard } from "./DealerMapCard";
import { DealerDetails } from "./DealerDetails";
import { ArrowLeft, ArrowRight, LocateFixed, Minus, Plus, Search, Store } from "lucide-react";
import { dealerDistanceMeters, formatDealerDistance } from "../../utils/dealerDistance";
import { findTestRideStore, supportsTestRideService, testRideStores } from "../../data/testRideStores";
import { Breadcrumbs } from "../ui/Breadcrumbs";
import "../../styles/pages/Dealers.scss";

type Place = { id: string; place_name: string; address_name: string; road_address_name: string; phone: string; x: string; y: string; distance: string; place_url: string };
type Point = object;
type MapInstance = { setCenter(p: Point): void; panTo(p: Point): void; getLevel(): number; setLevel(n: number): void; setBounds(b: object): void; relayout(): void };
type Overlay = { setMap(m: MapInstance | null): void };
type Maps = {
    load(cb: () => void): void;
    LatLng: new (lat: number, lng: number) => Point;
    LatLngBounds: new () => { extend(p: Point): void };
    Map: new (el: HTMLElement, options: { center: Point; level: number }) => MapInstance;
    CustomOverlay: new (options: { position: Point; content: HTMLElement; yAnchor: number }) => Overlay;
    services: { Places: new () => { keywordSearch(q: string, cb: (data: Place[], status: string) => void, options?: { location: Point; sort: string }): void }; Status: { OK: string; ZERO_RESULT: string }; SortBy: { DISTANCE: string } };
};
let sdkPromise: Promise<Maps> | undefined;
function loadMaps(): Promise<Maps> {
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise<Maps>((resolve, reject) => {
        const key = import.meta.env.VITE_KAKAO_MAP_KEY;
        if (!key) { reject(new Error("카카오맵 키가 설정되지 않았어요.")); return; }
        const getMaps = () => (window as unknown as { kakao?: { maps?: Maps } }).kakao?.maps;
        const ready = () => {
            const maps = getMaps();
            if (!maps) { reject(new Error("카카오맵 SDK를 불러오지 못했어요.")); return; }
            maps.load(() => resolve(maps));
        };
        if (getMaps()) { ready(); return; }
        const script = document.createElement("script");
        script.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + encodeURIComponent(key) + "&autoload=false&libraries=services";
        script.async = true;
        script.onload = ready;
        script.onerror = () => { script.remove(); reject(new Error("카카오맵 연결에 실패했어요.")); };
        document.head.appendChild(script);
    }).catch((error: unknown) => { sdkPromise = undefined; throw error; });
    return sdkPromise;
}

const normalizeStoreName = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const maxNearbyAccuracy = 1000;
const dealerFilters = ["전체", "시승 가능", "피팅 가능", "연락처 있음"] as const;
type DealerFilter = typeof dealerFilters[number];
const storeNameWithoutBrand = (value: string) => normalizeStoreName(value).replace(/^스페셜라이즈드/, "");
const directoryPlaces: Place[] = testRideStores.map((store) => ({
    id: `directory-${store.id}`, place_name: store.name, address_name: store.address, road_address_name: "",
    phone: "", x: String(store.longitude), y: String(store.latitude), distance: "",
    place_url: `https://map.kakao.com/link/search/${encodeURIComponent(store.name)}`,
}));

function directoryMatches(term: string) {
    const key = storeNameWithoutBrand(term);
    return directoryPlaces.filter((place) => {
        const store = findTestRideStore(place.place_name);
        return [place.place_name, place.address_name, ...(store?.aliases ?? [])].some((value) => normalizeStoreName(value).includes(key));
    });
}


export function DealerFinder({ home = false, onSelectStore, initialStore = "", initialAddress = "" }: {
    home?: boolean; onSelectStore?: (name: string, address: string) => void; initialStore?: string; initialAddress?: string;
}) {
    const [query, setQuery] = useState(initialStore);
    const [linkedStore, setLinkedStore] = useState(initialStore);
    const [places, setPlaces] = useState<Place[]>(() => !home && !onSelectStore ? directoryMatches(initialStore) : []);
    const [selected, setSelected] = useState<Place | null>(null);
    const [message, setMessage] = useState("지도를 불러오는 중이에요.");
    const [ready, setReady] = useState(false);
    const [filter, setFilter] = useState<DealerFilter>("전체");
    const [searched, setSearched] = useState(false);
    const [origin, setOrigin] = useState<GeolocationCoordinates>();
    const nearby = Boolean(origin);
    const container = useRef<HTMLDivElement>(null);
    const map = useRef<MapInstance | null>(null);
    const sdk = useRef<Maps | null>(null);
    const overlays = useRef<Overlay[]>([]);
    const request = useRef(0);
    const stopPositionWatch = useRef<() => void>(() => {});
    const approximate = origin !== undefined && origin.accuracy > maxNearbyAccuracy;
    const headingId = home ? "home-dealers-heading" : onSelectStore ? "pickup-dealers-heading" : "dealers-heading";
    const Heading = home ? "h2" : "h1";
    const standalone = !home && !onSelectStore;
    const showSearchPanel = home || standalone;
    const navigate = useNavigate();
    const bookingDialog = useRef<HTMLDialogElement>(null);
    const [bookingStore, setBookingStore] = useState<BookingStore | null>(null);
    const [member, setMember] = useState(false);

    useEffect(() => {
        if (onSelectStore) return;
        let active = true;
        let stop: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) stop = auth.onAuthStateChanged((user) => setMember(Boolean(user)), () => setMember(false));
        }).catch(() => { if (active) setMember(false); });
        return () => { active = false; stop?.(); };
    }, [onSelectStore]);

    function startBooking(store: BookingStore) {
        const registered = findTestRideStore(store.name);
        if (!registered) return;
        store = { ...store, id: registered.id };
        if (member) {
            navigate("/dealers/reserve", { state: { store } });
            return;
        }
        setBookingStore(store);
        bookingDialog.current?.showModal();
    }


    const visiblePlaces = useMemo(() => {
        if (filter === "전체") return places;
        if (filter === "연락처 있음") return places.filter(({ phone }) => Boolean(phone?.trim()));
        const service = filter === "시승 가능" ? "시승" : "피팅";
        return places.filter(({ place_name }) => {
            const store = findTestRideStore(place_name);
            return store && supportsTestRideService(store, service);
        });
    }, [places, filter]);

    const choose = useCallback((place: Place) => {
        setSelected(place);
        const instance = map.current;
        const maps = sdk.current;
        if (!instance || !maps) return;

        const position = new maps.LatLng(Number(place.y), Number(place.x));
        if (instance.getLevel() > 3) instance.setLevel(3);
        instance.setCenter(position);
    }, []);

    useEffect(() => {
        let active = true;
        let observer: ResizeObserver | undefined;
        loadMaps().then((maps) => {
            if (!active || !container.current) return;
            sdk.current = maps;
            const instance = new maps.Map(container.current, { center: new maps.LatLng(37.4979, 127.0276), level: 7 });
            map.current = instance;
            observer = new ResizeObserver(() => instance.relayout());
            observer.observe(container.current);
            setReady(true);
            setMessage("지역 또는 매장명을 검색해 주세요.");
        }).catch((error: Error) => { if (active) setMessage(error.message); });
        return () => {
            active = false;
            request.current++;
            stopPositionWatch.current();
            observer?.disconnect();
            overlays.current.forEach((overlay) => overlay.setMap(null));
            overlays.current = [];
            map.current = null;
            sdk.current = null;
        };
    }, []);

    useEffect(() => {
        const maps = sdk.current;
        const instance = map.current;
        if (!maps || !instance) return;
        overlays.current.forEach((overlay) => overlay.setMap(null));
        const bounds = new maps.LatLngBounds();
        overlays.current = visiblePlaces.map((place, index) => {
            const position = new maps.LatLng(Number(place.y), Number(place.x));
            bounds.extend(position);
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = String(index + 1);
            button.title = place.place_name;
            button.setAttribute("aria-label", place.place_name);
            button.style.cssText = `width:30px;height:30px;border:2px solid white;border-radius:50%;background:${selected?.id === place.id ? "#a80000" : "#222"};color:white;font-weight:700;cursor:pointer;box-shadow:0 2px 5px #0004`;
            button.onclick = () => choose(place);
            const overlay = new maps.CustomOverlay({ position, content: button, yAnchor: 1 });
            overlay.setMap(instance);
            return overlay;
        });
        if (origin) {
            const position = new maps.LatLng(origin.latitude, origin.longitude);
            const marker = document.createElement("span");
            marker.className = "dealer-finder__origin-marker";
            marker.textContent = approximate ? "대략적인 내 위치" : "내 위치";
            const overlay = new maps.CustomOverlay({ position, content: marker, yAnchor: 1 });
            overlay.setMap(instance);
            overlays.current.push(overlay);
            bounds.extend(position);
            if (!selected && visiblePlaces.length === 0) instance.panTo(position);
            else if (!selected) instance.setBounds(bounds);
        } else if (!selected && visiblePlaces.length > 1) instance.setBounds(bounds);
        else if (!selected && visiblePlaces.length === 1) instance.panTo(new maps.LatLng(Number(visiblePlaces[0].y), Number(visiblePlaces[0].x)));
        return () => { overlays.current.forEach((overlay) => overlay.setMap(null)); overlays.current = []; };
    }, [visiblePlaces, choose, origin, approximate, selected, ready]);

    const lookup = useCallback((term: string, coordinates?: GeolocationCoordinates, openStore = false) => {
        const maps = sdk.current;
        if (!maps && !standalone) return;
        stopPositionWatch.current();
        const token = ++request.current;
        const location = maps && coordinates && new maps.LatLng(coordinates.latitude, coordinates.longitude);
        setSelected(null);
        setSearched(true);
        if (openStore) setFilter("전체");
        if (!openStore) setLinkedStore("");
        setOrigin(coordinates);
        const fallback = standalone && !coordinates ? directoryMatches(term) : [];
        setPlaces(fallback);
        if (!maps) {
            setMessage(fallback.length ? "등록된 매장 목록을 표시하고 있어요." : "등록된 매장에서 검색 결과를 찾지 못했어요.");
            return;
        }
        setMessage("매장을 검색하고 있어요.");
        new maps.services.Places().keywordSearch(term && !normalizeStoreName(term).startsWith("스페셜라이즈드") ? "스페셜라이즈드 " + term : term || "스페셜라이즈드", (data, status) => {
            if (token !== request.current) return;
            if (status === maps.services.Status.OK) {
                const keyword = storeNameWithoutBrand(term);
                const filtered = keyword ? data.filter((place) =>
                    [place.place_name, place.address_name, place.road_address_name].some((value) =>
                        normalizeStoreName(value || "").includes(keyword)
                    )
                ) : data;
                const ranked = coordinates ? filtered.map((place) => {
                    const latitude = Number(place.y);
                    const longitude = Number(place.x);
                    if (!place.x || !place.y || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return { ...place, distance: "" };
                    return { ...place, distance: String(dealerDistanceMeters(coordinates, { latitude, longitude })) };
                }).sort((a, b) => Number(a.distance || Infinity) - Number(b.distance || Infinity)) : filtered;
                const exact = openStore && keyword ? ranked.find((place) => storeNameWithoutBrand(place.place_name) === keyword ||
                    Boolean(findTestRideStore(term) && findTestRideStore(place.place_name)?.id === findTestRideStore(term)?.id)) : undefined;
                const matches = [...ranked, ...fallback.filter((entry) => !ranked.some((place) =>
                    findTestRideStore(place.place_name)?.id === findTestRideStore(entry.place_name)?.id))];
                setPlaces(exact ? [exact] : matches);
                if (exact) {
                    choose(exact);
                    setLinkedStore("");
                }
                setMessage(matches.length ? "" : "검색 결과가 없어요. 다른 지역이나 매장명으로 검색해 주세요.");
            } else {
                setMessage(status === maps.services.Status.ZERO_RESULT ? "검색 결과가 없어요. 다른 지역이나 매장명으로 검색해 주세요." : "매장 검색에 실패했어요. 잠시 후 다시 시도해 주세요.");
            }
        }, location ? { location, sort: maps.services.SortBy.DISTANCE } : undefined);
    }, [choose, standalone]);

    useEffect(() => {
        if (!ready || !standalone) return;
        const timer = window.setTimeout(() => lookup(initialStore, undefined, Boolean(initialStore)), 0);
        return () => window.clearTimeout(timer);
    }, [ready, initialStore, lookup, standalone]);

    const findNearby = () => {
        if (!ready || !sdk.current) return;
        if (!navigator.geolocation) { setMessage("이 브라우저는 위치 정보를 지원하지 않아요."); return; }
        stopPositionWatch.current();
        const token = ++request.current;
        setSelected(null);
        setLinkedStore("");
        setOrigin(undefined);
        setPlaces([]);
        setSearched(true);
        setMessage("현재 위치를 확인하고 있어요.");
        const geolocation = navigator.geolocation;
        let best: GeolocationCoordinates | undefined;
        const finish = (error?: GeolocationPositionError) => {
            if (token !== request.current) return;
            stopPositionWatch.current();
            if (best) lookup("", best);
            else setMessage(error?.code === 1
                ? "위치 권한을 허용한 뒤 다시 눌러 주세요."
                : "기기에서 위치를 받지 못했어요. 위치 서비스를 켠 뒤 다시 시도해 주세요.");
        };
        const timer = window.setTimeout(() => finish(), 6000);
        const watch = geolocation.watchPosition(({ coords }) => {
            if (token !== request.current || !Number.isFinite(coords.accuracy) ||
                !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return;
            if (!best || coords.accuracy < best.accuracy) best = coords;
            if (best.accuracy <= maxNearbyAccuracy) finish();
        }, (error) => {
            if (error.code === 1) finish(error);
        }, { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 });
        stopPositionWatch.current = () => {
            window.clearTimeout(timer);
            geolocation.clearWatch(watch);
            stopPositionWatch.current = () => {};
        };
    };
    const search = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); lookup(query.trim()); };

    return (
        <section className={home ? "dealer-finder dealer-finder--home" : onSelectStore ? "dealer-finder" : "dealer-finder dealer-finder--page"} aria-labelledby={headingId}>
            {standalone && <Breadcrumbs className="dealer-finder__breadcrumb" items={[{ label: "대리점 찾기" }]} />}
            {!onSelectStore && <header><Heading id={headingId}>FIND A STORE</Heading><p>{standalone ? "대리점 찾기" : "가까운 매장에서 직접 타 보고 결정하세요."}</p></header>}
            <div className="dealer-finder__layout">
                <div className="dealer-finder__panel">
                    {onSelectStore && <h2 id={headingId}>수령 매장 찾기</h2>}
                    <div className={showSearchPanel ? "dealer-finder__search-row" : "dealer-finder__search-stack"} hidden={standalone && Boolean(selected) && !initialStore}>
                        <form className="dealer-finder__search" id={home ? "home-dealer-search" : standalone ? "dealer-page-search" : undefined} onSubmit={search}>
                            <Search size={17} aria-hidden="true" />
                            <input aria-label="지역 또는 매장명" placeholder="지역 · 매장명 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
                            {!showSearchPanel && <button type="submit" disabled={!ready} aria-label="매장 검색"><ArrowRight size={18} /></button>}
                        </form>
                        <button className="dealer-finder__location" type="button" disabled={!ready} onClick={findNearby}>{showSearchPanel ? "내 위치로 찾기" : <><LocateFixed size={17} /> 내 주변 매장 보기</>}</button>
                    </div>
                    {showSearchPanel && !(standalone && selected) && <div className="dealer-finder__filters" role="group" aria-label="매장 검색 필터">
                        {dealerFilters.map((label) => <button key={label} type="button" aria-pressed={filter === label}
                            disabled={!ready && !standalone} onClick={() => {
                                setFilter(label);
                                setSelected(null);
                                if (!searched && !standalone) lookup(query.trim());
                            }}>{label}</button>)}
                    </div>}
                    {showSearchPanel && !searched && !selected && !linkedStore && <div className="dealer-finder__intro">
                        <h3>지역이나 매장명을 입력해 주세요.</h3>
                        <p>가까운 매장의 위치를 검색하고 매장 상세 정보를 확인할 수 있어요.</p>
                    </div>}
                    {message && (!showSearchPanel || message !== "지역 또는 매장명을 검색해 주세요.") && <p className="dealer-finder__message" role="status">{message}</p>}
                    {showSearchPanel && !selected && (home || standalone) && <button className="dealer-finder__action dealer-finder__action--red" type="submit" form={home ? "home-dealer-search" : "dealer-page-search"} disabled={!ready && !standalone}>대리점 찾기</button>}
                    {!selected && filter !== "전체" && <p className="dealer-finder__distance">{filter === "연락처 있음"
                        ? "연락처가 등록된 매장만 표시합니다." : "시승·피팅 필터는 사이트에 등록된 시연용 매장 정보를 기준으로 표시합니다."}</p>}
                    {!selected && places.length > 0 && visiblePlaces.length === 0 && <p role="status">선택한 필터에 해당하는 매장이 없어요.</p>}
                    {origin && <p className="dealer-finder__accuracy">{approximate ? "정확도가 낮아 기기가 알려준 대략적인 위치로 검색했어요. " : "지도에서 내 위치를 확인하세요. "}브라우저 위치 오차 약 {formatDealerDistance(origin.accuracy)}</p>}
                    {!selected && visiblePlaces.length > 0 && <div className="dealer-finder__results">
                        <h3>{approximate ? "대략적인 위치 주변 매장" : nearby ? "가까운 매장" : "검색 결과"} {visiblePlaces.length}곳</h3>
                        {nearby && <p className="dealer-finder__distance">{approximate ? "추정 위치" : "현재 위치"} 기준 · 직선거리 가까운 순</p>}
                        <ul>{visiblePlaces.map((place, index) => <li key={place.id} className={standalone ? "dealer-finder__result-card" : undefined}>
                            <button type="button" onClick={() => choose(place)}>
                                <span className="dealer-finder__pin-number">{index + 1}</span>
                                <span>{place.place_name}<small>{place.road_address_name || place.address_name}</small></span>
                                <span>{nearby && place.distance ? formatDealerDistance(Number(place.distance)) + " · " : ""}상세 보기 ›</span>
                            </button>
                            {standalone && findTestRideStore(place.place_name) && <button className="dealer-finder__result-book" type="button" onClick={() => startBooking({
                                name: place.place_name, address: place.road_address_name || place.address_name,
                            })}>시승·피팅 예약</button>}
                        </li>)}</ul>
                    </div>}
                    {linkedStore && !selected && visiblePlaces.length === 0 && <div className="dealer-finder__detail">
                        <h3>{linkedStore}</h3>
                        {initialAddress && <p>{initialAddress}</p>}
                        <div className="dealer-finder__detail-actions">
                            <a className="dealer-finder__action" href={`https://map.kakao.com/link/search/${encodeURIComponent(initialAddress || linkedStore)}`} target="_blank" rel="noreferrer">카카오맵에서 길 찾기 <ArrowRight size={16} /></a>
                            {!onSelectStore && findTestRideStore(linkedStore) && <button type="button" className="dealer-finder__action dealer-finder__action--red" onClick={() => startBooking({ name: linkedStore, address: initialAddress })}>시승 + 피팅 예약하기 <ArrowRight size={16} /></button>}
                        </div>
                    </div>}
                    {selected && <div className="dealer-finder__detail">
                        <button type="button" onClick={() => { setSelected(null); setLinkedStore(""); }}><ArrowLeft size={15} /> 매장 목록</button>
                        <h3>{selected.place_name}</h3>
                        {standalone && nearby && selected.distance && <p className="dealer-finder__distance">현재 위치에서 {formatDealerDistance(Number(selected.distance))}</p>}
                        {standalone ? <DealerDetails key={selected.id} address={selected.road_address_name || selected.address_name} phone={selected.phone}
                            services={(["시승", "피팅"] as const).filter((service) => {
                                const store = findTestRideStore(selected.place_name);
                                return store && supportsTestRideService(store, service);
                            })} /> :
                            <dl><div><dt>주소</dt><dd>{selected.road_address_name || selected.address_name}</dd></div>{selected.phone && <div><dt>전화</dt><dd>{selected.phone}</dd></div>}</dl>}
                        {standalone && !member && findTestRideStore(selected.place_name) && <aside className="dealer-finder__member-note"><strong>MEMBERS ONLY · 회원 전용 서비스</strong><p>로그인 후 이 매장의 시승·피팅을 예약할 수 있어요.</p></aside>}
                        <div className="dealer-finder__detail-actions"><a className="dealer-finder__action" href={"https://map.kakao.com/link/to/" + encodeURIComponent(selected.place_name) + "," + selected.y + "," + selected.x} target="_blank" rel="noreferrer">길 찾기 <ArrowRight size={16} /></a>
                        {onSelectStore ? <button type="button" className="dealer-finder__action dealer-finder__action--red" onClick={() => onSelectStore(selected.place_name, selected.road_address_name || selected.address_name)}>이 매장 선택 <ArrowRight size={16} /></button> : findTestRideStore(selected.place_name) && <button type="button" className="dealer-finder__action dealer-finder__action--red" onClick={() => startBooking({ name: selected.place_name, address: selected.road_address_name || selected.address_name })}>이 매장에서 시승·피팅 예약 <ArrowRight size={16} /></button>}</div>
                        <a href={selected.place_url} target="_blank" rel="noreferrer">카카오맵 상세보기</a>
                    </div>}
                    {!showSearchPanel && !selected && places.length === 0 && <button className="dealer-finder__action" type="button" disabled={!ready} onClick={() => lookup("")}><Store size={16} /> 대리점 찾기 <ArrowRight size={16} /></button>}
                    {(!home || places.length > 0) && <p className="dealer-finder__note">카카오맵 장소 검색 결과이며 공식 대리점 여부는 방문 전 확인해 주세요.</p>}
                </div>
                <div className="dealer-finder__map" role="group" aria-label="카카오맵 매장 지도">
                    <div ref={container} style={{ width: "100%", height: "100%", minHeight: 240 }} />
                    {standalone && selected && <DealerMapCard
                        store={{ name: selected.place_name, address: selected.road_address_name || selected.address_name }}
                        directions={`https://map.kakao.com/link/to/${encodeURIComponent(selected.place_name)},${selected.y},${selected.x}`}
                        member={member} onBook={findTestRideStore(selected.place_name) ? startBooking : undefined} />}
                    <div className="dealer-finder__zoom" style={{ zIndex: 5 }} role="group" aria-label="지도 확대 및 축소">
                        <button type="button" disabled={!ready} aria-label="지도 확대" onClick={() => { const m = map.current; if (m) m.setLevel(Math.max(1, m.getLevel() - 1)); }}><Plus size={17} /></button>
                        <button type="button" disabled={!ready} aria-label="지도 축소" onClick={() => { const m = map.current; if (m) m.setLevel(Math.min(14, m.getLevel() + 1)); }}><Minus size={17} /></button>
                    </div>
                    <button className="dealer-finder__map-location" style={{ zIndex: 5 }} type="button" disabled={!ready} aria-label="내 주변 매장 찾기" onClick={findNearby}><LocateFixed size={21} /></button>
                </div>
            </div>
            {!onSelectStore && <DealerBookingDialog dialog={bookingDialog} store={bookingStore} />}
        </section>
    );
}
