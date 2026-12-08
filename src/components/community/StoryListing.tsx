import { Pagination } from "../ui/Pagination";
import { communityPhotoSources } from "../../data/communityPhotos";
import { useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { communityImages } from "../../data/community";
import { SortSelect } from "./SortSelect";
import { storyTags, storyTagLabel, storySearch, type Story } from "../../data/communityStories";

const pageSize = 8;
const visiblePageCount = 4;

type Props = {
    stories: readonly Story[];
    tag?: string;
    oldestFirst: boolean;
    requestedPage: number;
};

export function StoryListing({ stories, tag, oldestFirst, requestedPage }: Props) {
    const [, setParams] = useSearchParams();
    const listing = useRef<HTMLElement>(null);
    const pageCount = Math.ceil(stories.length / pageSize);
    const page = Number.isInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), Math.max(pageCount, 1)) : 1;
    const firstPage = Math.min(Math.max(page - 1, 1), Math.max(pageCount - visiblePageCount + 1, 1));
    const pages = Array.from({ length: Math.min(visiblePageCount, pageCount) }, (_, index) => firstPage + index);
    const current = stories.slice((page - 1) * pageSize, page * pageSize);
    const goToPage = (number: number) => storySearch({ tag, oldestFirst, page: number });
    const selectFilter = (event: React.MouseEvent<HTMLAnchorElement>, query: string) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setParams(query, { state: { filterScrollY: window.scrollY }, preventScrollReset: true });
    };
    const scrollToListing = () => listing.current?.scrollIntoView({ block: "start" });

    return (
        <section className="community-stories review-list" ref={listing} aria-labelledby="story-list-title">
            <header className="review-list__heading"><h2 id="story-list-title">스토리 · 가이드</h2><p>선수들의 이야기와 라이딩에 필요한 가이드를 만나보세요.</p></header>
            <div className="review-list__toolbar">
            <div className="review-list__filters"><div role="group" aria-label="스토리 분류">
                <Link to={storySearch({ oldestFirst })} onClick={(event) => selectFilter(event, storySearch({ oldestFirst }))} preventScrollReset aria-current={!tag ? "page" : undefined}>전체</Link>
                {storyTags.map(({ id, label }) => (
                    <Link key={id} to={storySearch({ tag: id, oldestFirst })} onClick={(event) => selectFilter(event, storySearch({ tag: id, oldestFirst }))} preventScrollReset aria-current={tag === id ? "page" : undefined}>{label}</Link>
                ))}
            </div><div className="review-list__meta"><span className="review-list__count" aria-live="polite">스토리 · 가이드 {stories.length}개</span><SortSelect label="스토리 정렬" value={oldestFirst ? "oldest" : "newest"} options={[{ value: "newest", label: "최신순" }, { value: "oldest", label: "오래된순" }]} onChange={value => setParams(storySearch({ tag, oldestFirst: value === "oldest" }), { state: { filterScrollY: window.scrollY }, preventScrollReset: true })} /></div></div></div>
            <div className="community-guides__grid community-stories__grid">
                {current.map((story, index) => (
                    <Link className="community-guide" to={`/community/stories/${story.id}`} state={{ storyList: goToPage(page) }} key={story.id}>
                        <div className="community-guide__photo">
                            <img src={communityImages + story.image} {...communityPhotoSources(story.image, "(max-width: 640px) 50vw, 25vw", [640, 960, 1440])} alt="" loading={index < 4 ? "eager" : "lazy"} />
                        </div>
                        <div className="community-card-meta">
                            <span>{story.tags.map(storyTagLabel).join(", ") || "스토리"}</span>
                            <h2>{story.title}</h2>
                            {story.date && <time dateTime={story.date}>{story.date.replaceAll("-", ".")}</time>}
                        </div>
                    </Link>
                ))}
            </div>
            {!current.length && <p className="community-stories__empty">이 분류에 등록된 스토리가 없어요.</p>}
            <Pagination className="community-stories__pages" label="스토리 페이지" page={page} pageCount={pageCount} pages={pages} pageHref={goToPage} onLinkClick={scrollToListing} />
        </section>
    );
}
