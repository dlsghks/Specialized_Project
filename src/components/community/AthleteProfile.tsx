import { useHorizontalSwipe } from "../../hooks/useHorizontalSwipe";
import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import { athleteImage, officialCommunity, type Athlete, type AthleteGroup } from "../../data/community";
import { athleteProfiles, demiProfile, detailPhoto } from "../../data/communityDetails";
import { communityStories, storySearch, storyTags } from "../../data/communityStories";
import { formatProductPrice, products } from "../../data/products";
import { colors, tarmacProduct } from "../../pages/productTarmac";
import { AthleteCard } from "./AthleteRow";
import { DetailNavigation, DetailShare } from "./CommunityDetailActions";

const raceKit = [
    ...colors.slice(0, 2).map((color) => ({
        key: color.key, id: tarmacProduct.id, name: tarmacProduct.name,
        detail: color.name, image: color.gallery[0].image, price: tarmacProduct.price, priceFrom: false,
    })),
    ...["rapide-clx-iii", "evade-4", "rapide-cockpit"].flatMap((id) => products.filter((product) => product.id === id).map((product) => ({
        key: id, id, name: product.name, detail: product.category,
        image: id === "evade-4" ? detailPhoto("demi-evade-4") : product.image,
        price: product.price, priceFrom: product.page?.priceFrom,
    }))),
];

const kitBreakpoints = { 540: { slidesPerView: 2.5 }, 850: { slidesPerView: 3.4 }, 1200: { slidesPerView: "auto" as const } };

function AthleteRaceGallery({ gallery }: { gallery: readonly { image: string; alt: string; wide: boolean }[] }) {
    const [lead, setLead] = useState(0);
    const photos = [...gallery.slice(lead), ...gallery.slice(0, lead)];
    const swipe = useHorizontalSwipe(offset => setLead(current => Math.max(0, Math.min(gallery.length - 1, current + offset))), gallery.length > 1);
    return (
        <section className="community-detail__section community-width athlete-detail__carousel" aria-labelledby="race-gallery-title">
            <header className="community-detail__heading">
                <h2 id="race-gallery-title">레이스 갤러리</h2>
                <div className="community-athletes__arrows">
                    <button type="button" disabled={lead === 0} onClick={() => setLead(lead - 1)} aria-label="이전 레이스 사진"><ChevronLeft size={18} strokeWidth={2.44} absoluteStrokeWidth aria-hidden="true" /></button>
                    <button type="button" disabled={lead === gallery.length - 1} onClick={() => setLead(lead + 1)} aria-label="다음 레이스 사진"><ChevronRight size={18} strokeWidth={2.44} absoluteStrokeWidth aria-hidden="true" /></button>
                </div>
            </header>
            <div className="athlete-detail__gallery" {...swipe}>
                {photos.map((photo) => <img draggable={false} src={photo.image} alt={photo.alt} loading="lazy" data-wide={photo.wide} key={photo.image} />)}
            </div>
            <p className="community-detail__sr-only" role="status">{photos[0].alt} · {lead + 1} / {gallery.length}</p>
        </section>
    );
}

function DemiRaceKit() {
    const slider = useRef<SwiperClass>(null);
    const [edges, setEdges] = useState({ start: true, end: false });
    const update = (swiper: SwiperClass) => setEdges({ start: swiper.isBeginning, end: swiper.isEnd });

    return (
        <section className="community-detail__section community-width athlete-detail__carousel" aria-labelledby="race-kit-title">
            <header className="community-detail__heading">
                <div><h2 id="race-kit-title">로드 우승 장비</h2><p>데미 볼러링의 로드 레이스 장비를 살펴보세요.</p></div>
                <div className="community-athletes__arrows">
                    <button type="button" disabled={edges.start} onClick={() => slider.current?.slidePrev()} aria-label="이전 로드 장비"><ChevronLeft size={18} strokeWidth={2.44} absoluteStrokeWidth aria-hidden="true" /></button>
                    <button type="button" disabled={edges.end} onClick={() => slider.current?.slideNext()} aria-label="다음 로드 장비"><ChevronRight size={18} strokeWidth={2.44} absoluteStrokeWidth aria-hidden="true" /></button>
                </div>
            </header>
            <div className="athlete-detail__carousel-track">
                <Swiper className="athlete-detail__kit" slidesPerView={1.65} breakpoints={kitBreakpoints} spaceBetween={16} grabCursor watchSlidesProgress
                    speed={window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350}
                    onSwiper={(swiper) => { slider.current = swiper; update(swiper); }} onSlideChange={update} onProgress={update} onResize={update}>
                    {raceKit.map(({ key, id, name, detail, image, price, priceFrom }) => (
                        <SwiperSlide key={key}>
                            {({ isVisible }) => (
                                <Link to={`/products/${id}`} className="athlete-detail__kit-card" tabIndex={isVisible ? undefined : -1}>
                                    <div><img src={image} alt="" loading="lazy" /></div>
                                    <h3>{name}</h3>
                                    <p>{detail}</p>
                                    <strong>{formatProductPrice(price, priceFrom)}</strong>
                                </Link>
                            )}
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </section>
    );
}

function AthleteResults({ results }: { results: readonly { race: string; years: string; result: string }[] }) {
    return (
        <section className="community-detail__section community-width" aria-labelledby="athlete-results-title">
            <header className="community-detail__heading athlete-detail__results-heading"><h2 id="athlete-results-title">성적 <strong>{results.length}</strong></h2></header>
            <ul className="athlete-detail__results">
                {results.map(({ race, years, result }) => (
                    <li key={race}><div><span>{years}</span><h3>{race}</h3></div><b>{result}</b></li>
                ))}
            </ul>
        </section>
    );
}

export function AthleteProfile({ athlete, group }: { athlete: Athlete; group: AthleteGroup }) {
    const isDemi = athlete.id === "demi-vollering";
    const name = isDemi ? demiProfile.name : athlete.name;
    const profile = isDemi ? demiProfile : athleteProfiles[athlete.id];
    const story = communityStories.find(({ id, tags }) => id === athlete.id && tags.includes("athletes-pro-cycling"));
    const position = group.athletes.indexOf(athlete);
    const previous = group.athletes.at((position || group.athletes.length) - 1);
    const next = group.athletes[(position + 1) % group.athletes.length];
    const list = `/community?tab=athletes&discipline=${group.id}`;
    const disciplineTag = group.id.endsWith("road") ? "road" : group.id === "gravel" ? "gravel" : "mountain";

    return (
        <article className="community-page community-detail athlete-detail">
            <DetailNavigation athlete crumb={name} returnTo={list} showMenu={false} />
            <header className="athlete-detail__hero" data-featured={isDemi || undefined}>
                <img className="athlete-detail__hero-photo" src={isDemi ? detailPhoto("demi-race-hero") : athleteImage(athlete.id)}
                    alt={isDemi ? "결승선에서 두 팔을 들어 올린 데미 볼러링" : athlete.name} fetchPriority="high" />
                <div className="athlete-detail__intro">
                    <div className="community-detail__chips">
                        <Link to={list}>{group.label}</Link>
                        {isDemi && <span>주목할 선수</span>}
                    </div>
                    <h1>{name}</h1>
                    {isDemi && <p className="athlete-detail__english-name" lang="en">{athlete.name}</p>}
                    <p className="athlete-detail__affiliation">{isDemi ? demiProfile.country : athlete.country} / {athlete.team}</p>
                    <dl className="athlete-detail__facts">
                        {isDemi && <div><dt>생년월일</dt><dd><time dateTime={demiProfile.birthDate}>{demiProfile.birthDate.replaceAll("-", ".")}</time></dd></div>}
                        <div><dt>국적</dt><dd className={isDemi ? "athlete-detail__fact-ko" : undefined}>{isDemi ? demiProfile.country : athlete.country}</dd></div>
                        <div><dt>팀</dt><dd>{athlete.team}</dd></div>
                        {isDemi && (
                            <div><dt>팔로우</dt><dd><a href={`https://www.instagram.com/${demiProfile.instagram}/`}>@{demiProfile.instagram}<img src={`${import.meta.env.BASE_URL}images/icons/instagram-color.png`} width={20} height={20} alt="Instagram" /></a></dd></div>
                        )}
                    </dl>
                    {isDemi ? (
                        <dl className="athlete-detail__stats">
                            <div><dt>주요 성적</dt><dd>{demiProfile.results.length}</dd></div>
                            <div><dt>리에주 팜므 우승</dt><dd>3</dd></div>
                            <div><dt>스페셜라이즈드 합류</dt><dd>{demiProfile.specializedSince}</dd></div>
                        </dl>
                    ) : (
                        <a className="community-detail__button community-detail__button--light" href={officialCommunity + athlete.id}>
                            공식 프로필 보기 <ArrowUpRight size={16} aria-hidden="true" />
                        </a>
                    )}
                </div>
            </header>

            <section className="community-detail__section community-width athlete-detail__story" aria-labelledby="athlete-story-title">
                <div><span className="community-detail__eyebrow">STORY</span>
                    <h2 id="athlete-story-title">{profile?.title ?? `${name}의 이야기`}</h2>
                </div>
                <div className="athlete-detail__bio">
                    {profile ? profile.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
                        : <p>{story?.summary ?? `${athlete.team} 소속 ${group.label} 선수입니다.`}</p>}
                    {story && !isDemi && <Link to={`/community/stories/${story.id}`}>스토리 읽기 <ArrowUpRight size={15} aria-hidden="true" /></Link>}
                </div>
            </section>

            {profile?.results.length ? <AthleteResults results={profile.results} /> : null}

            {isDemi && <AthleteRaceGallery gallery={demiProfile.gallery} />}

            {isDemi && (
                <>
                    <section className="athlete-detail__feature" aria-labelledby="featured-bike-title">
                        <img className="athlete-detail__feature-photo" src={detailPhoto("demi-favorite")} alt="레이스 저지를 입고 자전거 옆에 선 데미 볼러링" loading="lazy" />
                        <div className="athlete-detail__feature-copy">
                            <p id="featured-bike-title" className="athlete-detail__feature-label">데미 볼러링이 가장 좋아하는 스페셜라이즈드 제품</p>
                            <figure>
                                <blockquote><p>자전거에 처음 올라타는 순간부터<br />그냥 속도가 느껴져요.”</p></blockquote>
                                <figcaption>— 데미 볼러링 · 새 타막과 로발 휠 조합에 대해</figcaption>
                            </figure>
                            <div className="athlete-detail__feature-buttons">
                                <Link className="athlete-detail__feature-button" to={`/products/${tarmacProduct.id}`}>구매하기 <ChevronRight size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /></Link>
                                {story && <Link className="athlete-detail__feature-button athlete-detail__feature-button--outline" to={`/community/stories/${story.id}`}>선수 스토리 보기 <ChevronRight size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /></Link>}
                            </div>
                        </div>
                    </section>
                    <DemiRaceKit />
                </>
            )}

            <div className="community-detail__section community-width athlete-detail__tail">
                <div className="community-detail__meta">
                    <div className="community-detail__chips">
                        <span>태그</span>
                        <Link to={`/community${storySearch({ tag: "athletes-pro-cycling" })}`}>선수 및 프로 사이클링</Link>
                        <Link to={`/community${storySearch({ tag: disciplineTag })}`}>{storyTags.find(({ id }) => id === disciplineTag)?.label ?? group.description}</Link>
                    </div>
                    <DetailShare label="이 선수 공유하기" iconOnly />
                </div>
                <nav className="athlete-detail__neighbors" aria-label="이전 다음 선수">
                    {previous && (
                        <Link to={`/community/${previous.id}`}><span>‹ 이전 선수</span><strong>{previous.name}</strong><small>{previous.country} / {previous.team}</small></Link>
                    )}
                    <Link to={`/community/${next.id}`}><span>다음 선수 ›</span><strong>{next.name}</strong><small>{next.country} / {next.team}</small></Link>
                </nav>
                <section className="athlete-detail__teammates" aria-labelledby="related-athletes-title">
                    <header className="community-detail__heading">
                        <h2 id="related-athletes-title">{group.label} 선수</h2>
                        <Link className="athlete-detail__view-all" to={list}>전체 선수 보기 <ArrowRight size={16} aria-hidden="true" /></Link>
                    </header>
                    <div className="community-guides__grid">
                        {group.athletes.filter(({ id }) => id !== athlete.id).slice(0, 4).map((entry) => <AthleteCard key={entry.id} athlete={entry} />)}
                    </div>
                </section>
            </div>
        </article>
    );
}
