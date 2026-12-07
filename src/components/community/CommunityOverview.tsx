import { riderReviewImage, riderReviewPath, riderReviews } from "../../data/riderReviews";
import { getStoreReviews, storeReviewPath } from "../../data/storeReviews";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { athleteGroups, athleteImage, communityGuides, communityImages, officialCommunity } from "../../data/community";
import { communityStories } from "../../data/communityStories";
import "../../styles/components/community/CommunityOverview.scss";

const featureStories = [
    { id: "best-road-bikes", label: "스토리 · 가이드" },
    { id: "demo-11-creator-story", label: "스토리 · 가이드" },
    { id: "remco-evenepoel-and-specialized-sign-lifetime-partnership", label: "뉴스 · 이벤트" },
].flatMap(({ id, label }) => communityStories.filter((story) => story.id === id).map((story) => ({ ...story, label })));

const newsStories = ["tarmac-sl9-bike-level-guide", "crux-5-s-level-gravel-bike-guide", "tarmac-sl8-artist-series-ltd"]
    .flatMap((id) => communityStories.filter((story) => story.id === id));

const athletes = athleteGroups.flatMap((group) => group.athletes);
const featuredAthletes = ["remco-evenepoel", "lorena-wiebes", "loic-bruni", "haley-batten"]
    .flatMap((id) => athletes.filter((athlete) => athlete.id === id));

// 매장 후기는 브라우저에 작성한 후기를 포함하므로 렌더링할 때 읽는다.
const getReviewGroups = () => [
    {
        id: "community-purchase-reviews",
        title: "자전거 사용후기",
        cards: riderReviews.slice(0, 2).map((review) => ({
            title: review.title, summary: review.model, image: riderReviewImage(review.image), to: riderReviewPath(review.id), rating: review.rating,
        })),
    },
    {
        id: "community-store-reviews",
        title: "매장 체험 후기",
        cards: getStoreReviews().slice(0, 2).map((review) => ({
            title: review.title, summary: review.store, image: riderReviewImage(review.image), to: storeReviewPath(review.id), rating: review.rating,
        })),
    },
];

type PreviewCard = { title: string; image: string; to: string; summary?: string; date?: string | null; rating?: number };

const starPath = "M8.55859 0L10.5792 6.21885H17.1181L11.828 10.0623L13.8487 16.2812L8.55859 12.4377L3.26853 16.2812L5.28915 10.0623L-0.000914574 6.21885H6.53797L8.55859 0Z";

function OverviewStars({ rating }: { rating: number }) {
    return (
        <div className="community-overview__rating" role="img" aria-label={`5점 만점에 ${rating}점`}>
            <span className="community-overview__stars" aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                    <svg key={index} viewBox="0 0 18 17" data-filled={index < rating || undefined}><path d={starPath} /></svg>
                ))}
            </span>
            <span aria-hidden="true">{rating.toFixed(1)}</span>
        </div>
    );
}

function OverviewCard({ title, image, to, summary, date, rating }: PreviewCard) {
    return (
        <Link className="community-overview__card" to={to}>
            <div className="community-overview__photo"><img src={image} alt="" loading="lazy" /></div>
            {rating !== undefined && <OverviewStars rating={rating} />}
            <h3>{title}</h3>
            {summary && <p>{summary}</p>}
            {date && <time dateTime={date}>{date.replaceAll("-", ".")}</time>}
        </Link>
    );
}

// 섹션 제목 + 아웃라인 전체 보기 버튼 (선수 탭 하단 다른 스토리 · 가이드에서도 사용)
export function OverviewHeading({ id, title, to }: { id: string; title: string; to?: string }) {
    const label = `전체 보기: ${title}`;
    const arrow = <ArrowRight size={16} aria-hidden="true" />;
    return (
        <header className="community-overview__heading">
            <h2 id={id}>{title}</h2>
            {to && (to.startsWith("https://") ? (
                <a href={to} aria-label={label}>전체 보기 {arrow}</a>
            ) : (
                <Link to={`${to}#community-menu`} aria-label={label}>
                    전체 보기 {arrow}
                </Link>
            ))}
        </header>
    );
}

export function CommunityOverview() {
    const reviewGroups = getReviewGroups();
    return (
        <div className="community-overview">
            <section className="community-overview__features" aria-label="추천 콘텐츠">
                {featureStories.map((story, index) => (
                    <Link key={story.id} className="community-overview__feature" to={`/community/stories/${story.id}`}>
                        <img src={communityImages + story.image} alt="" loading={index === 0 ? "eager" : "lazy"} />
                        <div className="community-overview__feature-copy">
                            <span>{story.label}</span>
                            <h2>{story.title}</h2>
                            <p>{story.summary}</p>
                        </div>
                        <svg className="community-overview__feature-arrow" width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
                            <path d="M3.72 13h18.56M14.85 5.57 22.28 13l-7.43 7.43" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </Link>
                ))}
            </section>

            <section aria-labelledby="overview-reviews-title">
                <OverviewHeading id="overview-reviews-title" title="라이더들의 이야기" />
                <div className="community-overview__review-groups">
                    {reviewGroups.map((group) => (
                        <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`}>
                            <div className="community-overview__review-heading">
                                <h3 id={`${group.id}-title`}>{group.title}</h3>
                            </div>
                            <div className="community-overview__review-cards">
                                {group.cards.map((card) => <OverviewCard key={card.to} {...card} />)}
                            </div>
                        </section>
                    ))}
                </div>
            </section>

            <section aria-labelledby="overview-guides-title">
                <OverviewHeading id="overview-guides-title" title="스토리 · 가이드" to="?tab=stories" />
                <div className="community-overview__cards">
                    {communityGuides.slice(0, 3).map((guide) => (
                        <OverviewCard key={guide.id} title={guide.title} summary={guide.summary}
                            image={communityImages + guide.image} to={`/community/stories/${guide.id}`} />
                    ))}
                </div>
            </section>

            <section className="community-overview__athlete-band" aria-labelledby="overview-athletes-title">
                <OverviewHeading id="overview-athletes-title" title="스페셜라이즈드 선수" to="?tab=athletes" />
                <div className="community-overview__athletes">
                    {featuredAthletes.map((athlete) => (
                        <Link key={athlete.id} className="community-overview__athlete" to={`/community/${athlete.id}`}>
                            <img src={athleteImage(athlete.id)} alt="" loading="lazy" />
                            <div className="community-overview__athlete-copy">
                                <h3>{athlete.name}</h3>
                                <p>{athlete.team}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            <section id="community-news" aria-labelledby="overview-news-title">
                <OverviewHeading id="overview-news-title" title="뉴스 · 이벤트" to={`${officialCommunity}stories`} />
                <div className="community-overview__cards community-overview__news">
                    {newsStories.map((story) => (
                        <OverviewCard key={story.id} title={story.title} date={story.date}
                            image={communityImages + story.image} to={`/community/stories/${story.id}`} />
                    ))}
                </div>
            </section>
        </div>
    );
}
