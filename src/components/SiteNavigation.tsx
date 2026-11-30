import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "../styles/components/SiteNavigation.scss";

export type NavigationScreen = "main" | "bikes" | "equipment" | "road";

const official = "https://www.specialized.com/kr/ko";
const roadCatalog = "/products?category=로드";
const equipmentCatalog = "/products?type=equipment";
const cards = [
    { title: "커스터마이징", url: "/customize/intro", image: "home/hero-customization.webp" },
    { title: "라이더 커뮤니티", url: "/community", image: "home/hero-community-wide.webp" },
    { title: "대리점 찾기", url: "/dealers", image: "community/overview/dealer-exterior.webp" },
];
const bikeCategories = [
    ["전기 자전거", "/products?group=E-Bikes"],
    ["산악 자전거", "/products?category=산악"],
    ["그래블 자전거", "/products?category=그래블"],
    ["시티 자전거", "/products?category=액티브"],
    ["아동 자전거", "/products?category=아동용"],
];
const equipmentCategories = [
    ["모든 장비", equipmentCatalog],
    ["로드 장비", equipmentCatalog + "&discipline=road"],
    ["산악용 장비", equipmentCatalog + "&discipline=mountain"],
    ["그래블 장비", equipmentCatalog + "&discipline=gravel"],
    ["시티 자전거 장비", equipmentCatalog + "&discipline=city"],
];
const roadModels = [
    ["NEW Tarmac", "레이스를 위해 설계한 빠른 로드 자전거", roadCatalog + "&model=Tarmac"],
    ["Roubaix", "프런트 서스펜션을 장착한 엔듀런스 로드 자전거", "/products/roubaix-sl8-comp"],
    ["Aethos", "가볍고 경쾌한 주행감을 주는 로드 자전거", roadCatalog + "&model=Aethos"],
    ["Allez", "클래식 알루미늄 로드 자전거", roadCatalog + "&model=Allez"],
    ["Shiv", "타임 트라이얼에 최적화된 공기역학적 로드 자전거", official + "/shop/bikes/road-bikes/performance-road-bikes/shiv-tt"],
];

export function SiteNavigation({ screen, open, changeScreen, close }: {
    screen: NavigationScreen;
    open: boolean;
    changeScreen: (screen: NavigationScreen) => void;
    close: () => void;
}) {
    const back = useRef<HTMLButtonElement>(null);
    const bikes = useRef<HTMLButtonElement>(null);
    const road = useRef<HTMLButtonElement>(null);
    const equipment = useRef<HTMLButtonElement>(null);
    const previous = useRef<NavigationScreen>("main");

    useLayoutEffect(() => {
        if (open && screen !== previous.current) {
            const target = screen === "main"
                ? (previous.current === "equipment" ? equipment : bikes)
                : (screen === "bikes" && previous.current === "road" ? road : back);
            target.current?.focus();
        }
        previous.current = screen;
    }, [open, screen]);

    if (screen === "main") return (
        <>
            <button type="button" className="site-navigation__close" aria-label="메뉴 닫기" onClick={close}>
                <X size={32} strokeWidth={1.4} aria-hidden="true" />
            </button>
            <nav className="site-navigation__main" aria-label="쇼핑 및 바로가기">
                <h2 className="site-navigation__kicker" lang="en">SHOP</h2>
                <ul className="site-navigation__shop">
                    <li><button ref={bikes} type="button" onClick={() => changeScreen("bikes")}><ChevronRight aria-hidden="true" />자전거</button></li>
                    <li><button ref={equipment} type="button" onClick={() => changeScreen("equipment")}><ChevronRight aria-hidden="true" />장비</button></li>
                    <li><Link to="/products?type=sale" onClick={close}><ChevronRight aria-hidden="true" />특별혜택</Link></li>
                </ul>
                <h2 className="site-navigation__kicker" lang="en">MORE</h2>
                <ul className="site-navigation__cards">
                    {cards.map(({ title, url, image }) => (
                        <li key={url}>
                            <Link to={url} onClick={close}>
                                <img src={`${import.meta.env.BASE_URL}images/${image}`} alt="" />
                                <span>{title}</span>
                                <span className="site-navigation__card-arrow"><ArrowUpRight size={17} aria-hidden="true" /></span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
            <section className="site-navigation__benefits" aria-labelledby="menu-benefits">
                <h2 id="menu-benefits">구매 혜택</h2>
                <p>카드사 무이자 · 부분무이자 혜택 <a href={official + "/installments_information"} onClick={close}>자세히 보기</a></p>
                <p>50,000원 이상 주문 시 무료 배송</p>
            </section>
            <div className="site-navigation__footer"><Link to="/login" onClick={close}>로그인</Link></div>
        </>
    );

    return (
        <>
            <button ref={back} type="button" className="site-navigation__back" onClick={() => changeScreen(screen === "road" ? "bikes" : "main")}>
                <ArrowLeft size={18} aria-hidden="true" />{screen === "road" ? "자전거 메뉴로 돌아가기" : "메뉴로 돌아가기"}
            </button>
            {screen === "road" ? (
                <nav className="site-navigation__road" aria-label="로드 자전거">
                    <h2>로드 자전거</h2>
                    <section>
                        <Link className="site-navigation__section-link" to={roadCatalog} onClick={close}>퍼포먼스 로드 자전거 <ArrowRight size={18} aria-hidden="true" /></Link>
                        <ul>
                            {roadModels.map(([title, description, url]) => (
                                <li key={title}>
                                    {url.startsWith("https:") ? (
                                        <a className="site-navigation__model" href={url} onClick={close}><strong>{title}</strong><span>{description}</span></a>
                                    ) : (
                                        <Link className="site-navigation__model" to={url} onClick={close}><strong>{title}</strong><span>{description}</span></Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                    <section>
                        <h3>전기 로드 자전거</h3>
                        <a className="site-navigation__model" href={official + "/turbo-creo-2-comp-e5-sram-apex-eagle/p/4221861"} onClick={close}>
                            <strong>터보 Creo</strong><span>전기 로드와 그래블 라이딩을 위한 자전거</span>
                        </a>
                    </section>
                    <section>
                        <Link className="site-navigation__section-link" to={equipmentCatalog + "&category=프레임셋"} onClick={close}>로드 자전거 프레임 셋 <ArrowRight size={18} aria-hidden="true" /></Link>
                        <Link className="site-navigation__all" to={roadCatalog} onClick={close}>모든 로드 자전거 보기 <ArrowRight size={18} aria-hidden="true" /></Link>
                    </section>
                </nav>
            ) : (
                <nav className="site-navigation__categories" aria-label={screen === "bikes" ? "자전거 종류" : "장비 종류"}>
                    <h2>{screen === "bikes" ? "자전거" : "장비"}</h2>
                    <ul>
                        {screen === "bikes" && <>
                            <li><Link to="/products" onClick={close}>모든 자전거 보기 <ChevronRight aria-hidden="true" /></Link></li>
                            <li><button ref={road} type="button" onClick={() => changeScreen("road")}>로드 자전거 <ChevronRight aria-hidden="true" /></button></li>
                        </>}
                        {(screen === "bikes" ? bikeCategories : equipmentCategories).map(([title, url]) => (
                            <li key={title}><Link to={url} onClick={close}>{title}{screen === "bikes" && <ChevronRight aria-hidden="true" />}</Link></li>
                        ))}
                    </ul>
                </nav>
            )}
        </>
    );
}
