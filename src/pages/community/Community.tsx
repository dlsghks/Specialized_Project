import { communityPhotoSources } from "../../data/communityPhotos";
import { useLayoutEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AthleteRow } from "../../components/community/AthleteRow";
import { CommunityOverview, OverviewHeading } from "../../components/community/CommunityOverview";
import { RiderReviews } from "../../components/community/RiderReviews";
import { StoreReviews } from "../../components/community/StoreReviews";
import { StoryListing } from "../../components/community/StoryListing";
import { SortSelect } from "../../components/community/SortSelect";
import { athleteGroups, communityGuides, communityImages } from "../../data/community";
import { communityStories, storyTags } from "../../data/communityStories";
import "../../styles/pages/Community.scss";
import "../../styles/components/community/StoreReviews.scss";

const communityHeroes = {
    all: {
        image: "overview/rider-community-hero-hd.webp",
        title: "라이더 커뮤니티",
        description: "스페셜라이즈드와 함께하는 라이더들의 이야기",
    },
    "rider-reviews": {
        image: "stories/how-to-ride-climbs.webp",
        title: "자전거 사용후기",
        description: "라이더의 주행 경험과 사이즈 정보를 살펴보세요.",
    },
    "store-reviews": {
        image: "stories-hero.webp",
        title: "라이더 커뮤니티",
        description: "시승, 사이즈 상담과 정비까지 매장에서의 경험을 살펴보세요.",
    },
    stories: {
        image: "stories-hero.webp",
        title: "라이더 커뮤니티",
        description: "선수들의 이야기와 라이딩에 필요한 가이드를 만나보세요.",
    },
    athletes: {
        image: "details/radial-story-hero.webp",
        title: "라이더 커뮤니티",
        description: "스페셜라이즈드와 함께 달리는 선수들을 만나보세요.",
    },
};

const athleteCount = athleteGroups.reduce((count, group) => count + group.athletes.length, 0);

function CommunityGuides() {
    return (
        <section className="community-guides" aria-labelledby="community-guides-title">
            <OverviewHeading id="community-guides-title" title="다른 스토리 · 가이드" to="?tab=stories" />
            <div className="community-guides__grid">
                {communityGuides.map((guide) => (
                    <Link className="community-guide" to={`/community/${guide.id}`} key={guide.id}>
                        <div className="community-guide__photo"><img src={communityImages + guide.image} alt="" loading="lazy" /></div>
                        <div className="community-card-meta">
                            <span>{guide.category}</span>
                            <h3>{guide.title}</h3>
                            {"date" in guide && <time dateTime={guide.date}>{guide.date.replaceAll("-", ".")}</time>}
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export function Community() {
    const [params, setParams] = useSearchParams();
    const { hash, key, state } = useLocation();
    const requestedTab = params.get("tab");
    const tab = requestedTab === "athletes" || requestedTab === "stories" || requestedTab === "store-reviews" || requestedTab === "rider-reviews" ? requestedTab : "all";
    const hero = communityHeroes[tab];
    const discipline = tab === "athletes" ? athleteGroups.find((group) => group.id === params.get("discipline")) : undefined;
    // 선수 정렬: 기본순(기존 순서) · 이름순 — 종목 필터와 함께 주소에 유지
    const athleteSort = tab === "athletes" && params.get("sort") === "name" ? "name" : "default";
    const athleteQuery = (id?: string, sort = athleteSort) => `?tab=athletes${id ? `&discipline=${id}` : ""}${sort === "name" ? "&sort=name" : ""}`;
    const visibleGroups = (discipline ? [discipline] : athleteGroups).map((group) => athleteSort === "name"
        ? { ...group, athletes: [...group.athletes].sort((a, b) => a.name.localeCompare(b.name)) } : group);
    const storyTag = storyTags.find(({ id }) => id === params.get("tag"))?.id;
    const oldestFirst = params.get("sort") === "oldest";
    const stories = storyTag ? communityStories.filter(({ tags }) => tags.includes(storyTag)) : communityStories;
    const sortedStories = [...stories].sort((a, b) => {
        if (!a.date || !b.date) return Number(!a.date) - Number(!b.date);
        return oldestFirst ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
    });
    const menu = useRef<HTMLElement>(null);
    const previousTab = useRef<string>(undefined);

    useLayoutEffect(() => {
        const filterPosition = state?.filterScrollY;
        if (typeof filterPosition === "number" && Number.isFinite(filterPosition)) {
            window.scrollTo({ top: filterPosition, behavior: "instant" });
        } else if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
        else if (previousTab.current !== tab) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        previousTab.current = tab;
    }, [hash, key, state, tab]);

    useLayoutEffect(() => {
        const nav = menu.current;
        const current = nav?.querySelector("[aria-current='page']");
        if (!nav || !current) return;
        const box = nav.getBoundingClientRect();
        const item = current.getBoundingClientRect();
        nav.scrollLeft += item.left < box.left ? item.left - box.left : Math.max(0, item.right - box.right);
    }, [tab]);

    return (
        <div className="community-page">
            <header className="community-hero" data-tab={tab}>
                <img key={hero.image} src={communityImages + hero.image} {...communityPhotoSources(hero.image, "100vw", [960, 1600, 2560])} alt="" fetchPriority="high" />
                <div className="community-hero__copy community-width">
                    <h1>{hero.title}</h1>
                    <p>{hero.description}</p>
                </div>
            </header>

            <div className="community-nav" id="community-menu">
                <div className="community-nav__inner community-width">
                    <nav aria-label="커뮤니티 메뉴" ref={menu}>
                        <Link to="?tab=all" aria-current={tab === "all" ? "page" : undefined}>전체</Link>
                        <Link to="?tab=rider-reviews" aria-current={tab === "rider-reviews" ? "page" : undefined}>자전거 사용후기</Link>
                        <Link to="?tab=store-reviews" aria-current={tab === "store-reviews" ? "page" : undefined}>매장 체험 후기</Link>
                        <Link to="?tab=stories" aria-current={tab === "stories" ? "page" : undefined}>스토리 · 가이드</Link>
                        <Link to={athleteQuery()} aria-current={tab === "athletes" ? "page" : undefined}>선수</Link>
                    </nav>
                </div>
            </div>

            <div className="community-content community-width" data-tab={tab}>
                {tab === "all" && <CommunityOverview />}
                {tab === "store-reviews" && <StoreReviews />}
                {tab === "rider-reviews" && <RiderReviews />}
                {tab === "athletes" && (
                    <section className="review-list community-athlete-list" aria-labelledby="athlete-list-title">
                        <header className="review-list__heading"><h2 id="athlete-list-title">선수</h2><p>스페셜라이즈드와 함께 달리는 선수들을 만나보세요.</p></header>
                        <div className="review-list__toolbar">
                        <div className="review-list__filters"><div role="group" aria-label="선수 종목">
                            <Link to="?tab=athletes" preventScrollReset aria-current={!discipline ? "page" : undefined}>전체</Link>
                            {athleteGroups.map(group => <Link key={group.id} to={athleteQuery(group.id)} preventScrollReset aria-current={discipline?.id === group.id ? "page" : undefined}>{group.label}</Link>)}
                        </div><div className="review-list__meta"><span className="review-list__count" aria-live="polite">선수 {discipline?.athletes.length ?? athleteCount}명</span>
                            <SortSelect label="선수 정렬" value={athleteSort} options={[{ value: "default", label: "기본순" }, { value: "name", label: "이름순" }]} onChange={(sort) => setParams(athleteQuery(discipline?.id, sort).slice(1), { state: { filterScrollY: window.scrollY }, preventScrollReset: true })} />
                        </div></div></div>
                        <div className="community-roster">
                        {visibleGroups.map((group) => <AthleteRow key={`${group.id}-${athleteSort}`} group={group} />)}
                        </div>
                    </section>
                )}
                {tab === "athletes" && <CommunityGuides />}
                {tab === "stories" && <StoryListing stories={sortedStories} tag={storyTag} oldestFirst={oldestFirst} requestedPage={Number(params.get("page") ?? 1)} />}
            </div>
        </div>
    );
}
