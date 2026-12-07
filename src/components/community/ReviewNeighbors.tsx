import { Link } from "react-router-dom";

type Neighbor = { to: string; title: string; subject: string; date: string; displayDate: string };

export function ReviewNeighbors({ previous, next }: { previous?: Neighbor; next?: Neighbor }) {
    return (
        <nav className="rider-review-detail__neighbors" aria-label="이전 및 다음 후기">
            {[previous, next].map((review, index) => review && (
                <Link key={review.to} to={review.to}>
                    <strong>{index === 0 ? "이전 후기" : "다음 후기"}</strong>
                    <span>{review.title} · {review.subject}</span>
                    <time dateTime={review.date}>{review.displayDate}</time>
                </Link>
            ))}
        </nav>
    );
}
