import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Check, Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { communityGuides, communityImages, officialCommunity } from "../../data/community";
import { detailPhoto, radialStory, storyBodySections } from "../../data/communityDetails";
import { communityStories, storySearch, storyTagLabel, type Story } from "../../data/communityStories";
import { DetailNavigation, DetailShare } from "./CommunityDetailActions";
import { StoryProductCard } from "./StoryProductCard";

const tableOfContents = [
    { id: "radial-casing", name: "래디얼의 래디컬한 변화" },
    { id: "radial-ride", name: "라이딩은 어떻게 바뀔까요?" },
    { id: "radial-technology", name: "래디얼 기술의 작동 원리" },
    { id: "radial-products", name: "이 스토리의 제품" },
    { id: "radial-faq", name: "자주 묻는 질문" },
];

function StoryContents({ sections }: { sections: readonly { id: string; name: string }[] }) {
    const [active, setActive] = useState(() => window.location.hash.slice(1) || sections[0].id);

    useEffect(() => {
        const sync = () => setActive(window.location.hash.slice(1) || sections[0].id);
        window.addEventListener("hashchange", sync);
        return () => window.removeEventListener("hashchange", sync);
    }, [sections]);

    return (
        <aside className="story-detail__side">
            <nav aria-labelledby="article-contents-title">
                <h2 id="article-contents-title">목차</h2>
                {sections.map(({ id, name }) => (
                    <a href={`#${id}`} key={id} aria-current={active === id ? "location" : undefined}>
                        {name}
                    </a>
                ))}
            </nav>
            <div className="story-detail__share"><span aria-hidden="true">공유하기</span><DetailShare label="링크 복사" iconOnly /></div>
        </aside>
    );
}

// 영상 첫 장면을 썸네일로 사용 (스트림 주소의 같은 영상 ID로 이미지 서버에서 가져옴)
const videoPoster = radialStory.video.replace("//stream.", "//image.").replace(/\/[^/]+\.mp4$/, "/thumbnail.jpg?width=1280");

function RadialVideo() {
    const video = useRef<HTMLVideoElement>(null);
    const [started, setStarted] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [failed, setFailed] = useState(false);
    const play = () => {
        setStarted(true);
        void video.current?.play().catch(() => setFailed(true));
    };
    // 영상을 누르면 일시정지, 다시 누르면 재생
    const toggle = () => {
        if (!started || failed) return;
        if (video.current?.paused) play();
        else video.current?.pause();
    };
    const seek = (value: number) => {
        const current = video.current;
        if (!current?.duration) return;
        current.currentTime = value / 1000 * current.duration;
        setProgress(value / 1000);
    };
    return (
        <figure className="story-detail__video">
            <div data-playing={playing || undefined}>
                <video ref={video} poster={videoPoster} src={radialStory.video} playsInline preload="none"
                    aria-label="스페셜라이즈드 래디얼 MTB 타이어 영상" onClick={toggle} onError={() => setFailed(true)}
                    onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
                    onTimeUpdate={(event) => { const { currentTime, duration } = event.currentTarget; if (duration) setProgress(currentTime / duration); }} />
                {!playing && !failed && (
                    <button type="button" onClick={play} aria-label={started ? "래디얼 타이어 영상 이어서 재생" : "래디얼 타이어 영상 재생"}>
                        <svg viewBox="0 0 32 36" aria-hidden="true"><path d="M0 0L32 18L0 36Z" /></svg>
                    </button>
                )}
                {failed && <a className="community-detail__button" href={officialCommunity + radialStory.id}>공식 사이트에서 영상 보기 <ArrowUpRight size={15} aria-hidden="true" /></a>}
                {/* 재생바: 흰 바 위에 재생한 만큼 빨간색, 재생을 시작하면 위치 이동 가능 */}
                <input className="story-detail__progress" type="range" min={0} max={1000} step={1} value={Math.round(progress * 1000)}
                    disabled={!started || failed} aria-label="영상 재생 위치" aria-valuetext={`${Math.round(progress * 100)}%`}
                    style={{ "--progress": `${progress * 100}%` } as CSSProperties} onChange={(event) => seek(Number(event.target.value))} />
            </div>
            <figcaption>그리드 그래비티 래디얼 · 스페셜라이즈드</figcaption>
        </figure>
    );
}

function RadialArticle() {
    return (
        <>
            <div className="story-detail__section story-detail__opening community-width">
                <StoryContents sections={tableOfContents} />
                <section id="radial-casing" className="story-detail__copy">
                    <span className="community-detail__eyebrow">01</span>
                    <h2>{tableOfContents[0].name}</h2>
                    <p>래디얼 케이싱을 적용해 타이어가 지면의 변화에 더 유연하게 반응하도록 설계했습니다. 거친 트레일에서 접지를 확보하면서 조향에 필요한 지지력도 유지하는 것이 목표였습니다.</p>
                    <aside className="story-detail__callout">
                        <span>KEY TECHNOLOGY</span>
                        <h3>스위트 스팟 플라이 (Sweet-Spot Ply)</h3>
                        <p>공기압을 높이지 않고도 접지면을 넓히는 래디얼 케이싱 구조</p>
                    </aside>
                    <p>스페셜라이즈드는 실험실과 트레일에서 케이싱을 반복해서 시험했습니다. 방사 방향의 유연성을 높이고, 코너링을 지탱하는 옆면의 강성은 유지할 수 있는 각도를 찾았습니다.</p>
                </section>
            </div>

            <section className="story-detail__stats" aria-label="래디얼 케이싱 테스트 결과">
                <dl className="community-width">
                    {radialStory.stats.map(({ value, label, detail }) => (
                        <div key={label}><dt>{label}</dt><dd><strong>{value}</strong><span>{detail}</span></dd></div>
                    ))}
                </dl>
            </section>

            <div className="story-detail__section story-detail__article-width">
                <section id="radial-ride" className="story-detail__copy">
                    <span className="community-detail__eyebrow">02</span>
                    <h2>새로운 래디얼 MTB 타이어는<br />라이딩을 어떻게 바꿀까요?</h2>
                    <p>그리드 그래비티 래디얼은 타이어가 작은 요철과 큰 충격을 흡수하는 방식을 바꿉니다. 접지면이 넓어지면서 바위나 뿌리가 많은 오르막에서도 바퀴가 노면을 따라가기 쉬워집니다.</p>
                    <p>코너에서는 옆면이 하중을 받쳐 줍니다. 트레일에서 필요한 접지력과 안정성을 함께 고려한 구조입니다.</p>
                </section>
                <RadialVideo />
                <section id="radial-technology" className="story-detail__copy">
                    <span className="community-detail__eyebrow">03</span>
                    <h2>래디얼 기술은 어떻게 작동할까요?</h2>
                    <p>그리드 그래비티 래디얼은 일반적인 45–50°보다 케이싱 스레드의 각도를 높였습니다.</p>
                    <div className="story-detail__diagrams">
                        <figure><h3>일반 케이싱</h3><p>스레드 각도 45–50°</p><div aria-hidden="true" /><figcaption>← 회전 방향</figcaption></figure>
                        <figure><h3>그리드 그래비티 래디얼</h3><p>더 높은 스레드 각도 · 스위트 스팟</p><div aria-hidden="true" /><figcaption>← 회전 방향</figcaption></figure>
                    </div>
                    <ul className="story-detail__checklist">
                        <li><Check aria-hidden="true" /><div><strong>방사 방향 강성 30% 감소</strong><p>타이어가 지형을 따라 변형되기 쉬워집니다.</p></div></li>
                        <li><Check aria-hidden="true" /><div><strong>측면 강성 감소는 7%</strong><p>코너링에 필요한 지지력을 유지합니다.</p></div></li>
                        <li><Check aria-hidden="true" /><div><strong>기존 공기압에서 더 넓은 접지면</strong><p>케이싱 구조를 바꿔 같은 공기압에서 접지력을 높였습니다.</p></div></li>
                    </ul>
                </section>
            </div>

            <section id="radial-products" className="story-detail__section community-width" aria-labelledby="radial-products-title">
                <header className="community-detail__heading">
                    <h2 id="radial-products-title">이 스토리의 제품</h2>
                    <a className="story-detail__view-all" href={officialCommunity + "shop/cycling-gear/bike-parts/bike-tires"}>전체 타이어 보기 <ArrowRight size={16} aria-hidden="true" /></a>
                </header>
                <div className="story-detail__products">
                    {radialStory.products.map((item) => <StoryProductCard key={item.name} item={item} />)}
                </div>
            </section>

            <section id="radial-faq" className="story-detail__section story-detail__faq" aria-labelledby="radial-faq-title">
                <h2 id="radial-faq-title">자주 묻는 질문</h2>
                <div>
                    {radialStory.faq.map(({ question, answer }, index) => (
                        <details key={question} open={index === 0} name="radial-faq">
                            <summary><span aria-hidden="true">Q</span>{question}
                                <Plus className="story-detail__faq-plus" size={18} aria-hidden="true" /><Minus className="story-detail__faq-minus" size={18} aria-hidden="true" />
                            </summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
            </section>
        </>
    );
}

const radialRelated = [
    { id: "s-sizing", image: "guide-mtb-trail" },
    { id: "bike-maintenance-checklist", image: "guide-forest-path" },
    { id: "best-gravel-tires", image: "guide-gravel-path" },
].flatMap(({ id, image }) => communityStories.filter((story) => story.id === id).map((story) => ({ ...story, image: detailPhoto(image), to: `/community/stories/${id}` })));

function RelatedStories({ entry }: { entry: Story }) {
    const related = entry.id === radialStory.id
        ? [...radialRelated, {
            ...communityGuides[3], tags: ["mountain"], date: null,
            image: detailPhoto("guide-mountain-trail"), to: `/community/${communityGuides[3].id}`,
        }]
        : communityStories.filter((story) => story.id !== entry.id)
            .sort((a, b) => Number(b.tags.some((tag) => entry.tags.includes(tag))) - Number(a.tags.some((tag) => entry.tags.includes(tag))))
            .slice(0, 4)
            .map((story) => ({ ...story, image: communityImages + story.image, to: `/community/stories/${story.id}` }));

    return (
        <section className="story-detail__section community-width story-detail__related" aria-labelledby="related-stories-title">
            <header className="community-detail__heading">
                <h2 id="related-stories-title">다른 스토리 · 가이드</h2>
                <Link className="story-detail__view-all" to="/community?tab=stories">전체 보기 <ArrowRight size={16} aria-hidden="true" /></Link>
            </header>
            <div className="community-guides__grid">
                {related.map((story) => (
                    <Link className="community-guide" to={story.to} key={story.id}>
                        <div className="community-guide__photo"><img src={story.image} alt="" loading="lazy" /></div>
                        <div className="community-card-meta">
                            <span>{story.tags.map(storyTagLabel).join(", ") || "가이드"}</span>
                            <h3>{story.title}</h3>
                            {story.date && <time dateTime={story.date}>{story.date.replaceAll("-", ".")}</time>}
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}

function StoryBody({ entry, guideCategory }: { entry: Story; guideCategory?: string }) {
    const sections = [
        { id: "story-intro", name: "소개", text: entry.summary },
        ...(storyBodySections[entry.id] ?? []),
    ];

    return (
        <div className="story-detail__section story-detail__opening community-width">
            <StoryContents sections={sections} />
            <div className="story-detail__body">
                {sections.map(({ id, name, text }) => (
                    <section id={id} className="story-detail__copy" key={id}>
                        <h2>{name}</h2>
                        <p>{text}</p>
                    </section>
                ))}
                <a className="community-detail__button" href={officialCommunity + entry.id}>
                    {guideCategory ? "공식 가이드 읽기" : "공식 원문 읽기"} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
            </div>
        </div>
    );
}

export function CommunityArticle({ entry, guideCategory, returnToStories }: { entry: Story; guideCategory?: string; returnToStories: string }) {
    const isRadial = entry.id === radialStory.id;
    return (
        <article className="community-page community-detail story-detail">
            <DetailNavigation athlete={false} returnTo={`/community${returnToStories}`} showMenu={false} />
            <header className="story-detail__hero" data-featured={isRadial || undefined}>
                <img src={isRadial ? detailPhoto("radial-story-hero") : communityImages + entry.image} alt="" fetchPriority="high" />
                <div className="story-detail__hero-copy community-width">
                    <div className="community-detail__chips">
                        {entry.tags.map((tag) => <Link to={`/community${storySearch({ tag })}`} key={tag}>{storyTagLabel(tag)}</Link>)}
                        {!entry.tags.length && <span>{guideCategory || "스토리 · 가이드"}</span>}
                    </div>
                    <h1>{isRadial ? radialStory.title : entry.title}</h1>
                    {isRadial && <p>{radialStory.subtitle}</p>}
                    <div className="story-detail__byline">
                        {entry.date && <time dateTime={entry.date}>{entry.date.replaceAll("-", ".")}</time>}
                        <span>by Specialized</span>
                    </div>
                </div>
            </header>
            {isRadial ? <RadialArticle /> : <StoryBody entry={entry} guideCategory={guideCategory} />}
            <div className="community-detail__meta story-detail__article-width story-detail__meta">
                <div className="community-detail__chips">
                    <span>태그</span>
                    {entry.tags.map((tag) => <Link key={tag} to={`/community${storySearch({ tag })}`}>{storyTagLabel(tag)}</Link>)}
                    {!entry.tags.length && <span>{guideCategory || "스토리 · 가이드"}</span>}
                </div>
                <DetailShare label="이 스토리 공유하기" iconOnly />
            </div>
            <RelatedStories entry={entry} />
        </article>
    );
}
