import { ReviewNeighbors } from "../../components/community/ReviewNeighbors";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { BrowseLink } from "../../components/ui/BrowseLink";
import { useHorizontalSwipe } from "../../hooks/useHorizontalSwipe";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { Link, useLocation, useNavigate, useNavigationType, useParams } from "react-router-dom";
import { ReviewStars, RiderReviewCards } from "../../components/community/RiderReviews";
import { ReportButton, ReviewComments } from "../../components/community/ReviewComments";
import { readActivity, type ReviewActivity, type ReviewComment } from "../../components/community/reviewActivity";
import { formatProductPrice, products } from "../../data/products";
import { riderReviewImage, riderReviewList, riderReviewPath, getRiderReviews, type RiderReview } from "../../data/riderReviews";
import { NotFound } from "../errors/NotFound";
import "../../styles/pages/Community.scss";

const riderFields = ["키", "인심", "구매 사이즈", "라이딩 경력", "라이딩 빈도", "주 코스"];
const scoreFields = ["승차감", "무게감", "핸들링"];
const exampleComments: ReviewComment[] = [
    { id: "sample-1", author: "라이더 박○○", helpful: 3, body: "사이즈를 고를 때 어떤 부분을 가장 중요하게 보셨나요?", date: "2026-11-26" },
    { id: "sample-2", author: "홍길동", parentId: "sample-1", reviewAuthor: true, body: "매장에서 손이 핸들에 닿는 거리와 자세를 같이 비교해 봤어요.", date: "2026-11-26" },
    { id: "sample-3", author: "라이더 윤○○", body: "상세한 사용후기 감사합니다. 다음 시승 때 참고할게요.", date: "2026-11-25" },
    { id: "sample-4", author: "라이더 한○○", body: "평소 타는 코스가 비슷해서 도움이 됐어요.", date: "2026-11-24" },
];
export function RiderReviewDetail() {
    const { id } = useParams();
    const review = getRiderReviews().find((item) => item.id === id);
    return review ? <ReviewDetail key={review.id} review={review} /> : <NotFound />;
}

function ReviewDetail({ review }: { review: RiderReview }) {
    const [photoIndex, setPhotoIndex] = useState(0);
    const loginPrompt = useRef<HTMLDialogElement>(null);
    const { pathname, search, hash } = useLocation();
    const navigate = useNavigate();
    const navigationType = useNavigationType();
    const [user, setUser] = useState<User | null | undefined>();
    const key = `rider-review:${review.id}`;
    const [activity, setActivity] = useState(() => readActivity(key));
    const [storageError, setStorageError] = useState(false);

    useLayoutEffect(() => {
        const documentNavigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        const reloaded = navigationType === "POP" && documentNavigation?.type === "reload"
            && documentNavigation.name.split("#")[0] === window.location.href.split("#")[0];

        if (hash === "#review-comments") {
            if (!reloaded) {
                document.getElementById("review-comments")?.scrollIntoView();
                return;
            }
            // Drop the restored fragment so the browser cannot scroll back to it.
            void navigate({ pathname, search }, { replace: true });
        }
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [hash, navigate, navigationType, pathname, search]);

    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) unsubscribe = auth.onAuthStateChanged(setUser, () => setUser(null));
        }).catch(() => {
            if (active) setUser(null);
        });
        return () => {
            active = false;
            unsubscribe?.();
        };
    }, []);

    const photos = review.photos?.length ? review.photos : review.second ? [review.image, review.second] : [review.image];
    const swipe = useHorizontalSwipe(offset => setPhotoIndex(current => (current + offset + photos.length) % photos.length), photos.length > 1);
    const product = products.find(({ id }) => id === review.productId);
    // 예시 후기는 작성자·구매 매장 정보가 없어 시안의 기본값을 보여줌
    const author = review.author ?? (review.ownerId ? undefined : "홍길동");
    const store = review.store ?? (review.ownerId ? undefined : "매장명");
    const index = getRiderReviews().findIndex(({ id }) => id === review.id);
    const related = getRiderReviews().filter(({ id }) => id !== review.id).slice(0, 4);
    const all = getRiderReviews();
    const neighboring = [all[index - 1], all[index + 1]];

    const save = (next: ReviewActivity) => {
        setActivity(next);
        try {
            localStorage.setItem(key, JSON.stringify(next));
            setStorageError(false);
        } catch {
            setStorageError(true);
        }
    };

    const requestLogin = () => {
        if (!loginPrompt.current?.open) loginPrompt.current?.showModal();
    };

    const shared = { activity, save, user, requestLogin };

    const [previous, next] = neighboring.map((item) => item && ({
        to: riderReviewPath(item.id), title: item.title, subject: item.model, date: item.date,
        displayDate: item.date.replaceAll("-", "."),
    }));
    return <article className="rider-review-detail">
        <Breadcrumbs className="community-width rider-review-detail__breadcrumbs" items={[{ label: "라이더 커뮤니티", to: "/community" }, { label: "자전거 사용후기" }]} />
        <div className="community-width rider-review-detail__content">
            <div className="rider-review-detail__lead">
                <section className="rider-review-gallery" aria-label="자전거 사진">
                    <div className="rider-review-gallery__main" {...swipe}>
                        <img draggable={false} src={riderReviewImage(photos[photoIndex])} alt={`${review.model} 사진 ${photoIndex + 1}`} />
                        <span aria-live="polite">{photoIndex + 1} / {photos.length}</span>
                    </div>
                    {photos.length > 1 && <div className="rider-review-gallery__thumbs">
                        {photos.map((photo, index) => <button key={photo} type="button" aria-label={`사진 ${index + 1} 보기`} aria-pressed={index === photoIndex} onClick={() => setPhotoIndex(index)}>
                            <img src={riderReviewImage(photo)} alt="" />
                        </button>)}
                    </div>}
                </section>
                <div className="rider-review-detail__copy">
                    <header>
                        <div className="rider-review-detail__badges"><span>{review.category}</span><span>구매 인증</span></div>
                        <p>{review.model}</p>
                        <h1>{review.title}</h1>
                        <div className="rider-review-detail__meta"><ReviewStars rating={review.rating} /><span>{author && `${author} · `}<time dateTime={review.date}>{review.date.replaceAll("-", ".")}</time>{store && ` · 구매 매장: ${store}`}</span></div>
                    </header>
                    <section className="rider-review-detail__profile" aria-labelledby="review-rider-info">
                        <h2 id="review-rider-info">라이더 정보</h2>
                        <dl>{riderFields.map((field, i) => <div key={field}><dt>{field}</dt><dd>{review.rider[i]}</dd></div>)}</dl>
                    </section>
                    <section className="rider-review-detail__scores" aria-labelledby="review-scores">
                        <h2 id="review-scores">항목별 평가</h2>
                        {scoreFields.map((field, i) => <div className="rider-review-detail__score" key={field}>
                            <span>{field}</span><span className="rider-review-detail__bars" aria-hidden="true">
                                {[1, 2, 3, 4, 5].map((bar) => <i key={bar} data-filled={bar <= review.scores[i]} />)}
                            </span><strong aria-label={`5점 만점에 ${review.scores[i]}점`}>{review.scores[i]}.0</strong>
                        </div>)}
                        <div className="rider-review-detail__score"><span>사이즈 체감</span><div className="rider-review-detail__fit"><span>작게 나옴</span><strong>{review.fit}</strong><span>크게 나옴</span></div></div>
                    </section>
                    <div className="rider-review-detail__story">
                        <p className="rider-review-detail__body">{review.body}</p>
                        <ul className="rider-review-detail__tags">{review.tags.map((tag) => <li key={tag}>#{tag}</li>)}</ul>
                    </div>
                    <div className="rider-review-detail__actions">
                        <button className="rider-review-button" type="button" aria-pressed={activity.helpful}
                            disabled={user === undefined}
                            onClick={() => user ? save({ ...activity, helpful: !activity.helpful }) : requestLogin()}>도움돼요 {review.helpful + Number(activity.helpful)}</button>
                        <ReportButton {...shared} id="review" label="이 후기 신고" />
                    </div>
                    {product && <aside className="rider-review-detail__product">
                        {product.image && <img src={product.image} alt="" loading="lazy" />}
                        <div><small>이 후기의 모델</small><h2>{product.name}</h2><p>{formatProductPrice(product.price)}</p>
                            <Link className="rider-review-button rider-review-button--dark" to={`/products/${product.id}`}>이 모델 보러가기</Link>
                            <Link className="rider-review-button" to="/dealers/reserve">시승 예약</Link>
                        </div>
                    </aside>}
                </div>
            </div>
            {review.id === "tarmac-climb" && <aside className="rider-review-detail__reply">
                <div><strong>스페셜라이즈드 ○○점 답변</strong><time dateTime="2026-11-22">2026.11.22</time></div>
                <p>소중한 후기 감사합니다. 피팅 후 300km 정도 타신 뒤 무료 재점검을 받아보세요. 처음 세팅보다 더 편하게 맞춰 드릴게요.</p>
            </aside>}
            <ReviewComments {...shared} storageError={storageError} examples={review.id === "tarmac-climb" ? exampleComments : []} />
            <dialog className="rider-review-comments__login-dialog" ref={loginPrompt} aria-labelledby="review-login-title">
                <h2 id="review-login-title">로그인이 필요해요</h2>
                <p>댓글이나 답글을 남기고 도움돼요를 누르려면 로그인해 주세요.</p>
                <div>
                    <form method="dialog"><button className="rider-review-button" type="submit">닫기</button></form>
                    <Link className="rider-review-button rider-review-button--dark" to="/login"
                        state={{ reviewId: review.id }}>로그인 페이지로 이동</Link>
                </div>
            </dialog>
            <ReviewNeighbors previous={previous} next={next} />
            <section className="rider-review-detail__related" aria-labelledby="related-rider-reviews">
                <header><h2 id="related-rider-reviews">다른 라이더 후기</h2><BrowseLink to={`${riderReviewList}#community-menu`} accessibleLabel="전체 보기: 자전거 사용후기" /></header>
                <RiderReviewCards reviews={related} />
            </section>
        </div>
    </article>;
}
