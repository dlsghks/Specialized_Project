import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { DealerBookingDialog, type BookingStore } from "./DealerBookingDialog";
import { ArrowLeft, ArrowRight, LocateFixed, Search, Store } from "lucide-react";
import { dealerDistanceMeters, formatDealerDistance } from "../../utils/dealerDistance";
import { findTestRideStore, testRideStores } from "../../data/testRideStores";
import { Breadcrumbs } from "../ui/Breadcrumbs";
import "../../styles/pages/Dealers.scss";

type Place = { id: string; place_name: string; address_name: string; road_address_name: string; phone: string; x: string; y: string; distance: string; place_url: string };
type Point = object;
type MapInstance = {
    setCenter(p: Point): void; panTo(p: Point): void; getLevel(): number; setLevel(n: number): void;
    setBounds(b: object): void; relayout(): void; getProjection(): { containerPointFromCoords(p: Point): { x: number; y: number }; coordsFromContainerPoint(p: Point): Point };
};
type Overlay = { setMap(m: MapInstance | null): void };
type Maps = {
    load(cb: () => void): void;
    LatLng: new (lat: number, lng: number) => Point;
    Point: new (x: number, y: number) => Point;
    LatLngBounds: new () => { extend(p: Point): void };
    Map: new (el: HTMLElement, options: { center: Point; level: number }) => MapInstance;
    CustomOverlay: new (options: { position: Point; content: HTMLElement; yAnchor: number; zIndex?: number; clickable?: boolean }) => Overlay;
    event: { addListener(target: object, type: string, handler: () => void): void; removeListener(target: object, type: string, handler: () => void): void };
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
// 지도에서 핀 중심끼리 이 거리(px)보다 가까우면 숫자 묶음 아이콘으로 합친다.
// 팝업 아래 끝과 핀 사이: 핀 반지름 20 + 간격 16
const popupGap = 36;
const storeNameWithoutBrand = (value: string) => normalizeStoreName(value).replace(/^스페셜라이즈드/, "");
const placeAddress = (place: Place) => place.road_address_name || place.address_name;
const reserveState = (place: Place) => ({ store: { name: place.place_name, address: placeAddress(place), id: findTestRideStore(place.place_name)?.id, latitude: Number(place.y), longitude: Number(place.x) } });
// 카카오맵을 쓸 수 없을 때 보여 줄 등록 매장 목록
const directoryPlaces: Place[] = testRideStores.map((store) => ({
    id: `directory-${store.id}`, place_name: store.name, address_name: store.address, road_address_name: "",
    phone: store.phone, x: String(store.longitude), y: String(store.latitude), distance: "",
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
    const [places, setPlaces] = useState<Place[]>([]);
    const [selected, setSelected] = useState<Place | null>(null);
    const [message, setMessage] = useState("지도를 불러오는 중이에요.");
    const [ready, setReady] = useState(false);
    const [searched, setSearched] = useState(false);
    const [origin, setOrigin] = useState<GeolocationCoordinates>();
    const [popupHost] = useState(() => { const host = document.createElement("div"); host.className = "dealer-finder__popup-anchor"; return host; });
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
    // 시승·피팅 예약은 회원 전용: 비회원이 예약을 누르면 로그인·회원가입 안내 팝업을 띄운다.
    const bookingDialog = useRef<HTMLDialogElement>(null);
    const [bookingStore, setBookingStore] = useState<BookingStore | null>(null);
    // null: 로그인 상태 확인 중 (안내 바가 깜빡이지 않게 확인 전에는 비회원 안내를 숨긴다)
    const [member, setMember] = useState<boolean | null>(null);
    const guest = member === false;
    useEffect(() => {
        if (onSelectStore) return;
        let active = true;
        let stop: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) stop = auth.onAuthStateChanged((user) => setMember(Boolean(user)), () => setMember(false));
        }).catch(() => { if (active) setMember(false); });
        return () => { active = false; stop?.(); };
    }, [onSelectStore]);
    const guardBooking = (event: MouseEvent<HTMLAnchorElement>, store: BookingStore) => {
        if (!guest) return;
        event.preventDefault();
        setBookingStore(store);
        bookingDialog.current?.showModal();
    };

    const visiblePlaces = places;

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
        let detach = () => {};
        loadMaps().then((maps) => {
            if (!active || !container.current) return;
            sdk.current = maps;
            const instance = new maps.Map(container.current, { center: new maps.LatLng(37.4979, 127.0276), level: 7 });
            map.current = instance;
            observer = new ResizeObserver(() => instance.relayout());
            observer.observe(container.current);
            const onClick = () => setSelected(null);
            maps.event.addListener(instance, "click", onClick);
            detach = () => { maps.event.removeListener(instance, "click", onClick); };
            setReady(true);
            setMessage("지역 또는 매장명을 검색해 주세요.");
        }).catch((error: Error) => { if (active) setMessage(error.message); });
        return () => {
            active = false;
            request.current++;
            stopPositionWatch.current();
            observer?.disconnect();
            detach();
            overlays.current.forEach((overlay) => overlay.setMap(null));
            overlays.current = [];
            map.current = null;
            sdk.current = null;
        };
    }, []);

    // 검색 결과가 바뀌면 결과(와 내 위치)가 모두 보이게 지도를 맞춘다.
    useEffect(() => {
        const maps = sdk.current;
        const instance = map.current;
        if (!maps || !instance) return;
        const bounds = new maps.LatLngBounds();
        visiblePlaces.forEach((place) => bounds.extend(new maps.LatLng(Number(place.y), Number(place.x))));
        if (origin) {
            const position = new maps.LatLng(origin.latitude, origin.longitude);
            bounds.extend(position);
            if (visiblePlaces.length === 0) instance.panTo(position);
            else instance.setBounds(bounds);
        } else if (visiblePlaces.length > 1) instance.setBounds(bounds);
        else if (visiblePlaces.length === 1) instance.panTo(new maps.LatLng(Number(visiblePlaces[0].y), Number(visiblePlaces[0].x)));
    }, [visiblePlaces, origin]);

    // 핀 그리기: 축소해도 매장마다 S 로고 핀을 그대로 보여 준다 (묶음 핀·내 위치 원 없음).
    useEffect(() => {
        const maps = sdk.current;
        const instance = map.current;
        if (!maps || !instance) return;
        overlays.current.forEach((overlay) => overlay.setMap(null));
        overlays.current = visiblePlaces.map((place, index) => {
            const position = new maps.LatLng(Number(place.y), Number(place.x));
            const active = selected?.id === place.id;
            const button = document.createElement("button");
            button.type = "button";
            button.className = active ? "dealer-finder__pin dealer-finder__pin--active" : "dealer-finder__pin";
            // 지도 핀은 번호 대신 스페셜라이즈드 S 로고를 보여 준다 (목록 번호는 aria-label로 유지).
            const logo = document.createElement("span");
            logo.className = "dealer-finder__pin-logo";
            logo.setAttribute("aria-hidden", "true");
            button.replaceChildren(logo);
            button.title = place.place_name;
            button.setAttribute("aria-label", `${index + 1}. ${place.place_name}`);
            button.onclick = () => choose(place);
            const overlay = new maps.CustomOverlay({ position, content: button, yAnchor: .5, zIndex: active ? 3 : 2, clickable: true });
            overlay.setMap(instance);
            return overlay;
        });
        return () => { overlays.current.forEach((overlay) => overlay.setMap(null)); overlays.current = []; };
    }, [visiblePlaces, choose, selected, ready]);

    // 선택한 매장 팝업: 핀 바로 위에 띄운다.
    useEffect(() => {
        const maps = sdk.current;
        const instance = map.current;
        if (!maps || !instance || !selected || !showSearchPanel) return;
        const overlay = new maps.CustomOverlay({
            position: new maps.LatLng(Number(selected.y), Number(selected.x)), content: popupHost, yAnchor: 1, zIndex: 10, clickable: true,
        });
        overlay.setMap(instance);
        // 팝업이 지도 안에 들어오게 핀을 내린다. 시안: 기본 높이(305)면 지도 위 24, 주소가 두 줄이라 더 높으면 위 10까지 올린다.
        let frame: number | undefined;
        let tries = 0;
        const fit = () => {
            const popupHeight = (popupHost.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
            const mapHeight = container.current?.clientHeight ?? 0;
            // 카카오맵이 팝업을 지도에 붙이기 전이면 다음 프레임에 다시 잰다.
            if (!popupHeight || !mapHeight) { if (++tries < 30) frame = window.setTimeout(fit, 16); return; }
            const top = Math.max(10, 24 - (popupHeight - 305));
            const pinY = Math.min(mapHeight - 44, top + popupHeight + popupGap);
            const projection = instance.getProjection();
            const { y } = projection.containerPointFromCoords(new maps.LatLng(Number(selected.y), Number(selected.x)));
            // 애니메이션 없이 바로 옮긴다: 지도 중심을 핀이 내려갈 만큼 위로 올린다.
            const width = container.current?.clientWidth ?? 0;
            if (Math.abs(y - pinY) > 1) instance.setCenter(projection.coordsFromContainerPoint(new maps.Point(width / 2, mapHeight / 2 + y - pinY)));
        };
        frame = window.setTimeout(fit, 0);
        return () => { window.clearTimeout(frame); overlay.setMap(null); };
    }, [selected, showSearchPanel, popupHost, ready]);

    const lookup = useCallback((term: string, coordinates?: GeolocationCoordinates, openStore = false) => {
        const maps = sdk.current;
        if (!maps && !standalone) return;
        stopPositionWatch.current();
        const token = ++request.current;
        const location = maps && coordinates && new maps.LatLng(coordinates.latitude, coordinates.longitude);
        setSelected(null);
        setSearched(true);
        if (!openStore) setLinkedStore("");
        setOrigin(coordinates);
        // 대리점 찾기 페이지는 카카오 검색에 없는 등록 매장도 함께 보여 준다.
        const fallback = standalone && !coordinates ? directoryMatches(term) : [];
        setPlaces(maps ? [] : fallback);
        if (!maps) {
            setMessage(fallback.length ? "" : "등록된 매장에서 검색 결과를 찾지 못했어요.");
            return;
        }
        setMessage("매장을 검색하고 있어요.");
        new maps.services.Places().keywordSearch(term && !normalizeStoreName(term).startsWith("스페셜라이즈드") ? "스페셜라이즈드 " + term : term || "스페셜라이즈드", (data, status) => {
            if (token !== request.current) return;
            if (status === maps.services.Status.OK) {
                const keyword = openStore ? storeNameWithoutBrand(term) : normalizeStoreName(term);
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
                const exact = openStore && keyword ? ranked.find((place) => storeNameWithoutBrand(place.place_name) === keyword) : undefined;
                const matches = [...ranked, ...fallback.filter((entry) => !ranked.some((place) =>
                    findTestRideStore(place.place_name)?.id === findTestRideStore(entry.place_name)?.id))];
                setPlaces(exact ? [exact] : matches);
                if (exact) {
                    choose(exact);
                    setLinkedStore("");
                }
                setMessage(matches.length ? "" : "검색 결과가 없어요. 다른 지역이나 매장명으로 검색해 주세요.");
            } else if (fallback.length) {
                setPlaces(fallback);
                setMessage("");
            } else {
                setMessage(status === maps.services.Status.ZERO_RESULT ? "검색 결과가 없어요. 다른 지역이나 매장명으로 검색해 주세요." : "매장 검색에 실패했어요. 잠시 후 다시 시도해 주세요.");
            }
        }, location ? { location, sort: maps.services.SortBy.DISTANCE } : undefined);
    }, [choose, standalone]);

    useEffect(() => {
        if (ready && initialStore) lookup(initialStore, undefined, true);
    }, [ready, initialStore, lookup]);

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
            <header><Heading id={headingId}>{onSelectStore ? "수령 매장 찾기" : "FIND A STORE"}</Heading>{!onSelectStore && <p>{standalone ? "대리점 찾기" : "가까운 매장에서 직접 타 보고 결정하세요."}</p>}</header>
            <div className="dealer-finder__layout">
                <div className="dealer-finder__panel">
                    {!showSearchPanel && <h2>대리점 찾기</h2>}
                    <div className={showSearchPanel ? "dealer-finder__search-row" : "dealer-finder__search-stack"}>
                        <form className="dealer-finder__search" id={home ? "home-dealer-search" : standalone ? "dealer-page-search" : undefined} onSubmit={search}>
                            <Search size={20} strokeWidth={1.6} aria-hidden="true" />
                            <input aria-label="지역 또는 매장명" placeholder="지역 · 매장명 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
                            {!showSearchPanel && <button type="submit" disabled={!ready} aria-label="매장 검색"><ArrowRight size={18} /></button>}
                        </form>
                        <button className="dealer-finder__location" type="button" disabled={!ready} onClick={findNearby}>{showSearchPanel ? "내 위치로 찾기" : <><LocateFixed size={17} /> 내 주변 매장 보기</>}</button>
                    </div>
                    {showSearchPanel && !searched && !selected && !linkedStore && <div className="dealer-finder__intro">
                        <h3>지역이나 매장명을 입력해 주세요.</h3>
                        <p>가까운 매장의 위치를 검색하고 매장 상세 정보를 확인할 수 있어요.</p>
                    </div>}
                    {message && (!showSearchPanel || message !== "지역 또는 매장명을 검색해 주세요.") && <p className="dealer-finder__message" role="status">{message}</p>}
                    {showSearchPanel && places.length === 0 && <button className="dealer-finder__action dealer-finder__action--red" type="submit" form={home ? "home-dealer-search" : "dealer-page-search"} disabled={!ready && !standalone}>대리점 찾기</button>}
                    {!showSearchPanel && origin && <p className="dealer-finder__accuracy">{approximate ? "정확도가 낮아 기기가 알려준 대략적인 위치로 검색했어요. " : "지도에서 내 위치를 확인하세요. "}브라우저 위치 오차 약 {formatDealerDistance(origin.accuracy)}</p>}
                    {showSearchPanel && visiblePlaces.length > 0 && <div className="dealer-finder__results dealer-finder__results--cards">
                        <div className="dealer-finder__results-head"><h3>검색 결과 {visiblePlaces.length}곳</h3>{nearby && <span>가까운 순</span>}</div>
                        {guest && <p className="dealer-finder__members-bar">
                            <b>MEMBERS ONLY</b>
                            <span>회원 전용 · 로그인 후 예약할 수 있어요</span>
                            <Link to="/login" state={{ returnTo: "/dealers" }}>로그인</Link>
                        </p>}
                        <ul>{visiblePlaces.map((place, index) => <li key={place.id}>
                            <button type="button" className="dealer-finder__card" aria-pressed={selected?.id === place.id} aria-label={`${index + 1}. ${place.place_name}`} onClick={() => choose(place)}>
                                <span className="dealer-finder__card-name"><strong>{place.place_name}</strong><span>{placeAddress(place)}</span></span>
                                {nearby && place.distance && <span className="dealer-finder__card-distance">{formatDealerDistance(Number(place.distance))}</span>}
                                <small>시승 · 피팅 가능</small>
                            </button>
                            <Link className="dealer-finder__card-reserve" to="/dealers/reserve" state={reserveState(place)} onClick={(event) => guardBooking(event, reserveState(place).store)}>시승·피팅 예약</Link>
                        </li>)}</ul>
                    </div>}
                    {!showSearchPanel && !selected && visiblePlaces.length > 0 && <div className="dealer-finder__results"><h3>{approximate ? "대략적인 위치 주변 매장" : nearby ? "가까운 매장" : "검색 결과"} {visiblePlaces.length}곳</h3>{nearby && <p className="dealer-finder__distance">{approximate ? "추정 위치" : "현재 위치"} 기준 · 직선거리 가까운 순</p>}<ul>{visiblePlaces.map((place, index) => <li key={place.id}><button type="button" onClick={() => choose(place)}><span className="dealer-finder__pin-number">{nearby ? index + 1 : "•"}</span><span>{place.place_name}<small>{placeAddress(place)}</small></span><span>{nearby && place.distance ? formatDealerDistance(Number(place.distance)) + " · " : ""}상세 보기 ›</span></button></li>)}</ul></div>}
                    {linkedStore && !selected && <div className="dealer-finder__detail">
                        <h3>{linkedStore}</h3>
                        {initialAddress && <p>{initialAddress}</p>}
                        <div className="dealer-finder__detail-actions">
                            <a className="dealer-finder__action" href={`https://map.kakao.com/link/search/${encodeURIComponent(initialAddress || linkedStore)}`} target="_blank" rel="noreferrer">카카오맵에서 길 찾기 <ArrowRight size={16} /></a>
                            <Link className="dealer-finder__action dealer-finder__action--red" to="/dealers/reserve" state={{ store: { name: linkedStore, address: initialAddress } }} onClick={(event) => guardBooking(event, { name: linkedStore, address: initialAddress })}>시승 + 피팅 예약하기 <ArrowRight size={16} /></Link>
                        </div>
                    </div>}
                    {!showSearchPanel && selected && <div className="dealer-finder__detail">
                        <button type="button" onClick={() => { setSelected(null); setLinkedStore(""); }}><ArrowLeft size={15} /> 매장 목록</button>
                        <h3>{selected.place_name}</h3>
                        <dl><div><dt>주소</dt><dd>{placeAddress(selected)}</dd></div>{selected.phone && <div><dt>전화</dt><dd>{selected.phone}</dd></div>}</dl>
                        <div className="dealer-finder__detail-actions"><a className="dealer-finder__action" href={"https://map.kakao.com/link/to/" + encodeURIComponent(selected.place_name) + "," + selected.y + "," + selected.x} target="_blank" rel="noreferrer">길 찾기 <ArrowRight size={16} /></a>
                        {onSelectStore && <button type="button" className="dealer-finder__action dealer-finder__action--red" onClick={() => onSelectStore(selected.place_name, placeAddress(selected))}>이 매장 선택 <ArrowRight size={16} /></button>}</div>
                        <a href={selected.place_url} target="_blank" rel="noreferrer">카카오맵 상세보기</a>
                    </div>}
                    {!showSearchPanel && !selected && places.length === 0 && <button className="dealer-finder__action" type="button" disabled={!ready} onClick={() => lookup("")}><Store size={16} /> 대리점 찾기 <ArrowRight size={16} /></button>}
                    {!showSearchPanel && places.length > 0 && <p className="dealer-finder__note">카카오맵 장소 검색 결과이며 공식 대리점 여부는 방문 전 확인해 주세요.</p>}
                </div>
                <div className="dealer-finder__map" role="group" aria-label="카카오맵 매장 지도">
                    <div ref={container} style={{ width: "100%", height: "100%", minHeight: 240 }} />
                    <div className="dealer-finder__zoom" style={{ zIndex: 5 }} role="group" aria-label="지도 확대 및 축소">
                        <button type="button" disabled={!ready} aria-label="지도 확대" onClick={() => { const m = map.current; if (m) m.setLevel(Math.max(1, m.getLevel() - 1)); }}>+</button>
                        <button type="button" disabled={!ready} aria-label="지도 축소" onClick={() => { const m = map.current; if (m) m.setLevel(Math.min(14, m.getLevel() + 1)); }}>−</button>
                    </div>
                    <button className="dealer-finder__map-location" style={{ zIndex: 5 }} type="button" disabled={!ready} aria-label="내 주변 매장 찾기" onClick={findNearby}><svg width="48" height="48" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
                        <circle cx="24" cy="24" r="10.93" fill="none" stroke="currentColor" strokeWidth="2.13" />
                        <circle cx="24" cy="24" r="3.33" />
                        <rect x="22.93" y="6.67" width="2.13" height="6.67" /><rect x="22.93" y="34.67" width="2.13" height="6.67" />
                        <rect x="6.67" y="22.93" width="6.67" height="2.13" /><rect x="34.67" y="22.93" width="6.67" height="2.13" />
                    </svg></button>
                </div>
            </div>
            {showSearchPanel && selected && createPortal(<div className="dealer-finder__popup" role="dialog" aria-label={`${selected.place_name} 매장 정보`}>
                <div className="dealer-finder__popup-head">
                    <h3>{selected.place_name}</h3>
                    <ul className="dealer-finder__tags"><li>시승 · 피팅 가능</li>{guest && <li className="dealer-finder__tag--members">회원 전용 예약</li>}</ul>
                </div>
                <dl>
                    <div><dt>주소</dt><dd>{placeAddress(selected)}</dd></div>
                    <div><dt>연락처</dt><dd>{selected.phone ? <a href={"tel:" + selected.phone.replace(/[^\d+]/g, "")}>{selected.phone}</a> : "매장 연락처 확인"}</dd></div>
                    <div><dt>영업시간</dt><dd>{selected.place_url ? <a href={selected.place_url} target="_blank" rel="noreferrer">매장별 영업시간 확인</a> : "매장별 영업시간 확인"}</dd></div>
                    <div><dt>이용 가능</dt><dd>시승 · 피팅</dd></div>
                </dl>
                <div className="dealer-finder__popup-actions">
                    <a href={"https://map.kakao.com/link/to/" + encodeURIComponent(selected.place_name) + "," + selected.y + "," + selected.x} target="_blank" rel="noreferrer">길찾기</a>
                    <Link to="/dealers/reserve" state={reserveState(selected)} onClick={(event) => guardBooking(event, reserveState(selected).store)}>시승·피팅 예약</Link>
                </div>
            </div>, popupHost)}
            {!onSelectStore && <DealerBookingDialog dialog={bookingDialog} store={bookingStore} />}
        </section>
    );
}
