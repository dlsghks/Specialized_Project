import { CarouselArrow } from "../../components/ui/CarouselArrow";
import { BrowseLink } from "../../components/ui/BrowseLink";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, ArrowUpRight, ChevronRight, X } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import "swiper/css";
import { showcaseProductIds } from "../../data/showcaseProducts";
import { studioBikePhoto } from "../../data/studioBikePhotos";
import { riderReviewList, riderReviewPath, riderReviews } from "../../data/riderReviews";
import { photoFramingStyle } from "../../data/photoFraming";
import { DealerFinder } from "../../components/dealers/DealerFinder";
import { bikePhoto, customizeBikes } from "../../data/customize/customizeBikes";
import { colors, grades } from "../../data/catalog/productTarmac";
import "../../styles/pages/Home.scss";

const base = import.meta.env.BASE_URL + "images/";
const homeImages = base + "home/";
const equipment = "/products?type=equipment";
const showcaseCategories = { "tarmac-sl9": "ROAD", "demo-11": "MOUNTAIN", "crux-5": "GRAVEL" } as const;
// 쇼케이스 스와치는 상단·하단 투톤으로 보여 준다.
const twoTone = (top: string, bottom: string) => `linear-gradient(180deg, ${top} 0 49.9%, ${bottom} 50.1% 100%)`;
const tarmacShowcaseSwatches: Record<string, string> = {
    "Satin Silver Dust": twoTone("#cfd0d2", "#7d8082"),
    "Gloss Ruby Metallic": twoTone("#89323c", "#d7d8d9"),
    "Gloss White Silver Metallic": twoTone("#f1f1f1", "#b90025"),
};
const showcaseBikes = customizeBikes.map((bike) => ({
    id: bike.id,
    name: bike.name,
    category: showcaseCategories[bike.categoryId],
    fallbackImage: bikePhoto(bike.image),
    productId: showcaseProductIds[bike.categoryId],
    colors: bike.id === "tarmac-sl9"
        ? colors.map(({ name, swatch, gallery }) => ({ name, swatch: tarmacShowcaseSwatches[name] ?? swatch, ...gallery[0] }))
        : bike.colors.map(({ name, finish, image, framing }) => ({ name, swatch: finish, image: image ?? bikePhoto(bike.image), framing })),
}));
function ShowcaseArrow({ direction }: { direction: "previous" | "next" }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d={direction === "next" ? "M8.4 4.8L15.6 12L8.4 19.2" : "M15.6 4.8L8.4 12L15.6 19.2"} stroke="currentColor" strokeWidth="1.8" />
        </svg>
    );
}
// Keep enough slides around the centered bike for a seamless loop with three models.
const showcaseSlides = [...showcaseBikes, ...showcaseBikes];
const highlights = [
    {
        key: "customize", label: "S-LAB 3D CUSTOMIZATION", title: ["나만의 스페셜라이즈드,", "3D로 커스터마이징하세요"],
        action: "S-LAB 시작하기", to: "/customize", help: "커스터마이징 가이드",
        guide: [
            "라이딩 유형과 자전거 모델을 고른 뒤 프레임 사이즈와 컬러를 선택하세요.",
            "타이어·휠·핸들바·안장을 바꿔 보고, 3D 화면을 드래그하거나 확대해 구성을 확인하세요.",
            "추천 장비를 추가하고 선택 요약에서 구성을 저장하거나 장바구니에 담을 수 있어요.",
        ], image: homeImages + "hero-customization.webp",
    },
    {
        key: "advisor", label: "AI BIKE ADVISOR", title: ["몇 가지 질문으로 찾는", "나에게 맞는 스페셜라이즈드"],
        action: "AI 추천 시작하기", to: "/bike-finder", help: "추천 방식 알아보기",
        guide: [
            "누가 탈 자전거인지 고르고, 자주 달리는 길과 라이딩 스타일을 알려주세요.",
            "질문에 따라 전기 어시스트 필요 여부나 라이더 연령대를 선택하고, 생각한 예산 범위를 골라주세요.",
            "추천 결과에서 모델 특징과 가격을 확인하고 상품 상세로 이동할 수 있어요.",
        ], image: homeImages + "hero-advisor.webp",
    },
    {
        key: "community", label: "RIDER COMMUNITY", title: ["함께 달리는 라이더들의", "진짜 라이딩 이야기"],
        action: "라이더 후기 보기", to: "/community", help: "커뮤니티 둘러보기", image: homeImages + "hero-community-wide.webp",
    },
];
const parts = [
    { name: "TIRE", label: "타이어", image: homeImages + "products/tire.png" },
    { name: "HELMET", label: "헬멧", image: homeImages + "products/helmet.png" },
    { name: "CAGE", label: "물통 케이지", image: homeImages + "products/cage.png" },
    { name: "HANDLEBAR", label: "핸들바", image: homeImages + "products/handlebar.png" },
];
const stories = [
    { productId: "4293533", bike: grades[0], bikeImage: grades[0].image, image: homeImages + "rider-community-story.webp" },
    { productId: "4293534", bike: grades[1], bikeImage: studioBikePhoto("tarmac-s-level", grades[1].image, "측면").image, image: base + "customize/categories/road.webp" },
    { productId: "4293529", bike: grades[2], bikeImage: studioBikePhoto("tarmac-comp", grades[2].image, "측면").image, image: homeImages + "hero-community.webp" },
].map((story) => ({ ...story, review: riderReviews.find(({ productId }) => productId === story.productId) }));

const wrap = (index: number, count: number) => (index + count) % count;

export const Home = () => {
    const { hash, key, search } = useLocation();
    const navigationType = useNavigationType();
    const navigate = useNavigate();

    useLayoutEffect(() => {
        if (navigationType === "POP" && (key !== "default" || !hash)) {
            if (hash === "#ride-finder") {
                void navigate({ pathname: "/", search }, { replace: true });
            }
            if (!hash || hash === "#ride-finder") {
                // History traversal can restore focus and scroll after layout effects run.
                const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
                return () => cancelAnimationFrame(frame);
            }
        } else if (hash === "#ride-finder") {
            document.getElementById("ride-finder")?.scrollIntoView({ behavior: "instant" });
        }
    }, [hash, key, navigate, navigationType, search]);


    const [highlightIndex, setHighlightIndex] = useState(0);
    const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
    const showcase = useRef<SwiperClass | null>(null);
    const pendingBikePhotos = useRef(new Map<string, HTMLImageElement>());
    const [bikeIndex, setBikeIndex] = useState(0);
    const [bikeColors, setBikeColors] = useState<Record<string, number>>({ "tarmac-sl9": 1 });
    const [storyIndex, setStoryIndex] = useState(0);
    const featuredStory = useRef<HTMLElement>(null);
    const storyDirection = useRef(0);
    const [showGuide, setShowGuide] = useState(false);
    const guideDialog = useRef<HTMLDialogElement>(null);
    const highlight = highlights[highlightIndex];
    const currentBike = showcaseBikes[bikeIndex];
    const currentColorIndex = bikeColors[currentBike.id] ?? 0;
    const story = stories[storyIndex];
    const reviewPath = story.review ? riderReviewPath(story.review.id) : riderReviewList;
    const storyLabel = `STORY ${String(storyIndex + 1).padStart(2, "0")}`;

    useLayoutEffect(() => {
        if (!storyDirection.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const animation = featuredStory.current?.animate(
            [{ transform: `translateX(${storyDirection.current * 24}px)`, opacity: .75 }, { transform: "translateX(0)", opacity: 1 }],
            { duration: 260, easing: "ease-out" },
        );
        return () => animation?.cancel();
    }, [storyIndex]);

    const changeStory = (offset: number) => {
        storyDirection.current = offset;
        setStoryIndex((index) => wrap(index + offset, stories.length));
    };

    const changeBikeColor = async (index: number) => {
        const { id, colors } = currentBike;
        const pending = pendingBikePhotos.current;
        if (index === currentColorIndex) {
            pending.delete(id);
            return;
        }

        const photo = new Image();
        photo.src = colors[index].image;
        pending.set(id, photo);
        try {
            await photo.decode();
            if (pending.get(id) === photo) {
                setBikeColors((selected) => ({ ...selected, [id]: index }));
            }
        } catch {
            // Keep showing the current bike if the new photo cannot be loaded.
        } finally {
            if (pending.get(id) === photo) pending.delete(id);
        }
    };

    const changeHighlight = (offset: number) => {
        if (!offset) return;
        setHighlightIndex((index) => wrap(index + offset, highlights.length));
    };

    const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("a, button")) return;
        swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const finishSwipe = (event: PointerEvent<HTMLDivElement>, move: (offset: number) => void) => {
        const start = swipe.current;
        if (!start || start.id !== event.pointerId) return;
        swipe.current = null;
        const x = event.clientX - start.x;
        const y = event.clientY - start.y;
        if (Math.abs(x) >= 45 && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1);
    };

    return (
        <div className="home">
            <section className="home-hero" aria-label="주요 서비스">
                <div className="home-hero__viewport" onPointerDown={startSwipe} onPointerUp={(event) => finishSwipe(event, changeHighlight)}
                    onPointerCancel={() => { swipe.current = null; }} onLostPointerCapture={() => { swipe.current = null; }}>
                    <div className="home-hero__media" aria-hidden="true">
                        {highlights.map(({ key, image }, index) => (
                            <img className="home-hero__image" key={key} src={image} alt="" draggable={false}
                                data-slide={key} data-active={index === highlightIndex}
                                fetchPriority={index === 0 ? "high" : "low"} />
                        ))}
                    </div>
                    <div className="home-hero__content" key={highlight.key}>
                        <p className="home-eyebrow">
                            <img src={homeImages + "hero-specialized-mark.png"} alt="" width={30} height={30} />
                            {highlight.label}
                        </p>
                        <h1>
                            {highlight.title.map((line) => <span key={line}>{line}</span>)}
                        </h1>
                        <div className="home-hero__actions">
                            <Link className="home-link" to={highlight.to} state={highlight.to === "/bike-finder" ? { returnViaHistory: true } : undefined}>{highlight.action}</Link>
                            {highlight.guide ? (
                                <button className="home-link home-link--outline" type="button" aria-haspopup="dialog" aria-controls="home-guide"
                                    onClick={() => { guideDialog.current?.showModal(); setShowGuide(true); }}>{highlight.help}</button>
                            ) : <a className="home-link home-link--outline" href="#home-community">{highlight.help}</a>}
                        </div>
                    </div>
                </div>
                <div className="home-hero__controls">
                    <div className="home-hero__tabs" role="group" aria-label="히어로 슬라이드">
                        {highlights.map(({ label }, index) => (
                            <button key={label} type="button" aria-label={label} aria-pressed={index === highlightIndex}
                                onClick={() => changeHighlight(index - highlightIndex)}>
                                {index === highlightIndex && (
                                    <span className="home-hero__progress" data-paused={showGuide} aria-hidden="true"
                                        onAnimationEnd={() => changeHighlight(1)} />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <dialog id="home-guide" className="home-hero-guide" ref={guideDialog} aria-labelledby="home-guide-title"
                onClose={() => setShowGuide(false)}>
                <header>
                    <h2 id="home-guide-title">{highlight.help}</h2>
                    <form method="dialog"><button type="submit" aria-label="가이드 닫기"><X size={22} aria-hidden="true" /></button></form>
                </header>
                <ol>{highlight.guide?.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol>
                <Link className="home-link" to={highlight.to} state={highlight.to === "/bike-finder" ? { returnViaHistory: true } : undefined} onClick={() => guideDialog.current?.close()}>
                    {highlight.action}<ChevronRight size={17} aria-hidden="true" />
                </Link>
            </dialog>

            <section className="home-showcase" aria-labelledby="featured-bikes">
                <h2 id="featured-bikes">BIKE SHOWCASE</h2>
                <div className="home-showcase__stage">
                    <Swiper className="home-showcase__slider" slidesPerView="auto" centeredSlides loop grabCursor threshold={8} spaceBetween="2.5%"
                        speed={window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420}
                        onSwiper={(slider) => { showcase.current = slider; }}
                        onRealIndexChange={(slider) => setBikeIndex(slider.realIndex % showcaseBikes.length)}>
                        {showcaseSlides.map((bike, index) => {
                            const color = bike.colors[bikeColors[bike.id] ?? 0];
                            return (
                                <SwiperSlide className="home-showcase__slide" data-model={bike.id} key={`${bike.id}-${index}`}>
                                    {({ isActive }) => (
                                        <div className="home-showcase__photo">
                                            <img className="home-showcase__bike" key={color.image} src={color.image} alt={isActive ? `${bike.name} · ${color.name}` : ""}
                                                loading={isActive ? "eager" : "lazy"} draggable={false} style={photoFramingStyle(color.framing)}
                                                onError={({ currentTarget }) => {
                                                    if (currentTarget.getAttribute("src") !== bike.fallbackImage) currentTarget.src = bike.fallbackImage;
                                                }} />
                                        </div>
                                    )}
                                </SwiperSlide>
                            );
                        })}
                    </Swiper>
                    <CarouselArrow className="home-showcase__arrow home-showcase__arrow--previous" label="이전 자전거" direction="previous"
                        onClick={() => showcase.current?.slidePrev()} indicator={<ShowcaseArrow direction="previous" />} />
                    <CarouselArrow className="home-showcase__arrow home-showcase__arrow--next" label="다음 자전거" direction="next"
                        onClick={() => showcase.current?.slideNext()} indicator={<ShowcaseArrow direction="next" />} />
                    <p className="home-showcase__count">
                        <span>{String(bikeIndex + 1).padStart(2, "0")}</span>
                        <span>/ {String(showcaseBikes.length).padStart(2, "0")}</span>
                    </p>
                </div>
                <div className="home-showcase__info">
                    <p className="home-showcase__category">{currentBike.category}{currentBike.name.startsWith("S-Works") ? " · S-WORKS" : ""}</p>
                    <div className="home-showcase__bar">
                        <dl className="home-showcase__specs">
                            <div>
                                <dt>모델명</dt>
                                <dd aria-live="polite">{currentBike.name}</dd>
                            </div>
                            <div>
                                <dt>컬러</dt>
                                <dd className="home-showcase__colors" role="group" aria-label={`${currentBike.name} 색상`}>
                                    {currentBike.colors.map(({ name, swatch }, index) => (
                                        <button type="button" key={name} aria-label={name} aria-pressed={currentColorIndex === index}
                                            style={{ background: swatch }} onClick={() => void changeBikeColor(index)} />
                                    ))}
                                </dd>
                            </div>
                        </dl>
                        <Link className="home-showcase__detail" aria-label={`${currentBike.name} 자세히 보기`}
                            to={`/products/${currentBike.productId}?${new URLSearchParams({ color: currentBike.colors[currentColorIndex].name })}`}>
                            <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            <section className="home-ride-finder" id="ride-finder" aria-labelledby="ride-title">
                <img src={homeImages + "find-your-ride.webp"} alt="" loading="lazy" />
                <div>
                    <h2 id="ride-title">FIND YOUR RIDE</h2>
                    <p>라이딩 스타일과 목표에 맞는 자전거를 찾아보세요.</p>
                    <Link className="home-link" to="/bike-finder" state={{ returnViaHistory: true }}>AI 자전거 추천 받기</Link>
                </div>
                <p className="home-ride-finder__caption">SPECIALIZED · RIDER EXPERIENCE</p>
            </section>

            <div className="home-sections">
                <section className="home-products" aria-labelledby="bike-components">
                    <div className="home-section-heading">
                        <div><h2 id="bike-components">PRODUCT LIST</h2><p>라이딩에 필요한 스페셜라이즈드 부품과 용품을 한눈에 비교해 보세요.</p></div>
                        <BrowseLink to={equipment} label="전체 제품 보기" />
                    </div>
                    <ul className="home-components">
                        {parts.map(({ name, label, image }, index) => (
                            <li key={name}>
                                <Link to={equipment + "&category=" + encodeURIComponent(label)} aria-label={label + " 장비 둘러보기"}>
                                    <span className="home-components__media">
                                        <img src={image} alt="" loading="lazy" />
                                        <span className="home-components__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                                    </span>
                                    <div><span><strong>{name}</strong><span>{label}</span></span><span className="home-components__arrow"><ArrowRight size={18} aria-hidden="true" /></span></div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="home-community" id="home-community" aria-labelledby="community-title">
                    <div className="home-section-heading">
                        <div><h2 id="community-title">RIDER COMMUNITY</h2><p>스페셜라이즈드와 함께 달리는 라이더들의 실제 라이딩 경험을 만나보세요.</p></div>
                    </div>
                    <div className="home-community__carousel" onPointerDown={startSwipe}
                        onPointerUp={(event) => finishSwipe(event, changeStory)}
                        onPointerCancel={() => { swipe.current = null; }} onLostPointerCapture={() => { swipe.current = null; }}
                        onDragStart={(event) => { if (event.target instanceof HTMLImageElement) event.preventDefault(); }}>
                        <div className="home-community__aside home-community__aside--previous" aria-hidden="true">
                            <img src={stories[wrap(storyIndex - 1, stories.length)].bikeImage} alt="" loading="lazy" />
                        </div>
                        <article className="home-community__featured" ref={featuredStory}>
                            <div className="home-community__story">
                                <div className="home-community__story-media">
                                    <img src={story.image} alt="" loading="lazy" />
                                    <Link className="home-community__story-badge" to={reviewPath} aria-label={`${storyLabel} 후기 읽기`}>
                                        {storyLabel}
                                    </Link>
                                </div>
                                <p className="home-community__caption">{story.review ? `라이더 후기 · ${story.review.rider[2]} 사이즈` : "라이더 후기"}</p>
                                <h3>{story.review?.title ?? story.bike.name}</h3>
                                <p>{story.review?.body.split(". ")[0]?.replace(/\.$/, "")}{story.review && "."}</p>
                                <Link className="home-community__read" to={reviewPath}>후기 읽기 <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" /></Link>
                            </div>
                            <div className="home-community__bike">
                                <div className="home-community__bike-heading">
                                    <div>
                                        <h3>{story.bike.name}</h3>
                                        <p>{story.bike.specs.slice(0, 3).join(" · ")}</p>
                                    </div>
                                    <Link className="home-community__detail" to={`/products/${story.productId}`}>모델 자세히 보기</Link>
                                </div>
                                <img src={story.bikeImage} alt={story.bike.name} loading="lazy" />
                            </div>
                        </article>
                        <div className="home-community__aside home-community__aside--next" aria-hidden="true">
                            <img src={stories[wrap(storyIndex + 1, stories.length)].bikeImage} alt="" loading="lazy" />
                        </div>
                        <CarouselArrow className="home-carousel-button home-carousel-button--previous" label="이전 라이딩 이야기" direction="previous"
                        onClick={() => changeStory(-1)} indicator={<ShowcaseArrow direction="previous" />} />
                        <CarouselArrow className="home-carousel-button home-carousel-button--next" label="다음 라이딩 이야기" direction="next"
                        onClick={() => changeStory(1)} indicator={<ShowcaseArrow direction="next" />} />
                    </div>
                    <div className="home-community__progress">
                        <span aria-live="polite"><strong>{String(storyIndex + 1).padStart(2, "0")}</strong> / {String(stories.length).padStart(2, "0")}</span>
                        <div className="home-community__segments" aria-hidden="true">
                            {stories.map(({ productId }, index) => <span key={productId} data-active={index === storyIndex} />)}
                        </div>
                    </div>
                </section>

                <DealerFinder home />
            </div>
        </div>
    );
};
