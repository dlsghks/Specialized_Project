import { useState } from "react";
import { ReviewWriteLink } from "./ReviewWriteLink";
import { SortSelect } from "./SortSelect";
import { Link } from "react-router-dom";
import { riderReviewImage, riderReviewPath, getRiderReviews, type RiderReview } from "../../data/riderReviews";
import "../../styles/components/community/RiderReviews.scss";

export function ReviewStars({ rating }: { rating: number }) {
    return <span className="rider-review__stars"><span aria-hidden="true">{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span> <span aria-label={`5점 만점에 ${rating}점`}>{rating}.0</span></span>;
}

export function RiderReviewCards({ reviews }: { reviews: readonly RiderReview[] }) {
    return <ul className="rider-reviews__grid">
        {reviews.map((review) => <li key={review.id}>
            <Link className="rider-review-card" to={riderReviewPath(review.id)}>
                <div className="rider-review-card__photo"><img src={riderReviewImage(review.image)} alt="" loading="lazy" /></div>
                <div><span className="rider-review-card__model">{review.category} · {review.model}</span>
                    <h3>{review.title}</h3>
                    <time dateTime={review.date}>{review.date.replaceAll("-", ".")}</time>
                </div>
            </Link>
        </li>)}
    </ul>;
}

export function RiderReviews() {
    const [category, setCategory] = useState("전체");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);
    const visible = getRiderReviews().filter((review) => category === "전체" || review.category === category)
        .sort((a, b) => (sort === "rating" ? b.rating - a.rating : 0) || b.date.localeCompare(a.date));
    // 매장 체험 후기와 같이 한 페이지에 8개
    const count = Math.max(1, Math.ceil(visible.length / 8));
    return <section className="rider-reviews review-list" aria-labelledby="rider-reviews-title">
        <header className="review-list__heading"><h2 id="rider-reviews-title">라이더 사용후기</h2><p>기존 예시 후기와 이 브라우저에 작성한 후기를 표시합니다.</p></header>
        <div className="review-list__toolbar">
            <div className="review-list__summary">
                <span aria-live="polite">후기 {visible.length}개</span>
                <ReviewWriteLink kind="bike" />
            </div>
            <div className="review-list__filters">
                <div role="group" aria-label="자전거 종류">
                    {["전체", "로드", "산악", "그래블"].map((name) => <button key={name} type="button" aria-pressed={category === name} onClick={() => { setCategory(name); setPage(1); }}>{name}</button>)}
                </div>
                <SortSelect label="사용후기 정렬" value={sort} options={[{ value: "newest", label: "최신순" }, { value: "rating", label: "별점 높은 순" }]} onChange={(value) => { setSort(value); setPage(1); }} />
            </div>
        </div>
        <RiderReviewCards reviews={visible.slice((page - 1) * 8, page * 8)} />
        <nav className="store-pages" aria-label="후기 페이지">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="이전 페이지">‹</button>
            {Array.from({ length: count }, (_, i) => <button key={i} type="button" aria-current={page === i + 1 ? "page" : undefined} onClick={() => setPage(i + 1)}>{i + 1}</button>)}
            <button type="button" disabled={page === count} onClick={() => setPage(page + 1)} aria-label="다음 페이지">›</button>
        </nav>
    </section>;
}
