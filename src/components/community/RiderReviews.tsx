import { useState } from "react";
import { ReviewWriteLink } from "./ReviewWriteLink";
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
                <img src={riderReviewImage(review.image)} alt="" loading="lazy" />
                <div><span className="rider-review-card__model">{review.category} · {review.model}</span>
                    <h3>{review.title}</h3>
                    <ReviewStars rating={review.rating} />
                    <time dateTime={review.date}>{review.date.replaceAll("-", ".")}</time>
                </div>
            </Link>
        </li>)}
    </ul>;
}

export function RiderReviews() {
    const [category, setCategory] = useState("전체");
    const [sort, setSort] = useState("newest");
    const visible = getRiderReviews().filter((review) => category === "전체" || review.category === category)
        .sort((a, b) => (sort === "rating" ? b.rating - a.rating : 0) || b.date.localeCompare(a.date));
    return <section className="rider-reviews review-list" aria-labelledby="rider-reviews-title">
        <header className="review-list__heading"><h2 id="rider-reviews-title">라이더 사용후기</h2><p>기존 예시 후기와 이 브라우저에 작성한 후기를 표시합니다.</p></header>
        <div className="review-list__filters">
            <div role="group" aria-label="자전거 종류">
                {["전체", "로드", "산악", "그래블"].map((name) => <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}
            </div>
            <span aria-live="polite">후기 {visible.length}개</span>
            <select aria-label="사용후기 정렬" value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="newest">최신순</option><option value="rating">별점 높은 순</option>
            </select>
        </div>
        <ReviewWriteLink kind="bike" />
        <RiderReviewCards reviews={visible} />
    </section>;
}
