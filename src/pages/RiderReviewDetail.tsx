import { useHorizontalSwipe } from "../hooks/useHorizontalSwipe";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType, useParams } from "react-router-dom";
import { ReviewStars, RiderReviewCards } from "../components/community/RiderReviews";
import { formatProductPrice, products } from "../data/products";
import { riderReviewImage, riderReviewList, riderReviewPath, getRiderReviews, type RiderReview } from "../data/riderReviews";
import { NotFound } from "./NotFound";
import "../styles/pages/Community.scss";

const riderFields = ["키", "인심", "구매 사이즈", "라이딩 경력", "라이딩 빈도", "주 코스"];
const scoreFields = ["승차감", "무게감", "핸들링"];
const exampleComments: ReviewComment[] = [
    { id: "sample-1", author: "라이더 민", body: "사이즈를 고를 때 어떤 부분을 가장 중요하게 보셨나요?", date: "2026-11-26" },
    { id: "sample-2", author: "라이더 준", parentId: "sample-1", reviewAuthor: true, body: "매장에서 손이 핸들에 닿는 거리와 자세를 같이 비교해 봤어요.", date: "2026-11-26" },
    { id: "sample-3", author: "라이더 윤", body: "상세한 사용후기 감사합니다. 다음 시승 때 참고할게요.", date: "2026-11-25" },
    { id: "sample-4", author: "라이더 한", body: "평소 타는 코스가 비슷해서 도움이 됐어요.", date: "2026-11-24" },
];
type ReviewComment = { id: string; author: string; body: string; date: string; ownerId?: string; parentId?: string; reviewAuthor?: boolean };
type ReviewActivity = { helpful: boolean; comments: ReviewComment[]; helpfulReplies?: string[] };

function readActivity(key: string): ReviewActivity {
    try {
        const value = JSON.parse(localStorage.getItem(key) ?? "null");
        if (typeof value?.helpful === "boolean" && Array.isArray(value.comments)) return value;
    } catch { /* The review is still usable without browser storage. */ }
    return { helpful: false, comments: [] };
}

export function RiderReviewDetail() {
    const { id } = useParams();
    const review = getRiderReviews().find((item) => item.id === id);
    return review ? <ReviewDetail key={review.id} review={review} /> : <NotFound />;
}

function ReviewDetail({ review }: { review: RiderReview }) {
    const [photoIndex, setPhotoIndex] = useState(0);
    const [draft, setDraft] = useState("");
    const [replyTo, setReplyTo] = useState<string | null>(null);
    const [replyDraft, setReplyDraft] = useState("");
    const loginPrompt = useRef<HTMLDialogElement>(null);
    const { pathname, search, hash } = useLocation();
    const navigate = useNavigate();
    const navigationType = useNavigationType();
    const [expanded, setExpanded] = useState(false);
    const [newestFirst, setNewestFirst] = useState(false);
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
        void import("../firebase/firebase").then(({ auth }) => {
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
    const entries = [...(review.id === "tarmac-climb" ? exampleComments : []), ...activity.comments.slice().reverse()].sort((a, b) =>
        newestFirst ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
    const comments = entries.filter(({ parentId }) => !parentId);
    const helpfulReplies = activity.helpfulReplies ?? [];
    const index = getRiderReviews().findIndex(({ id }) => id === review.id);
    const related = getRiderReviews().filter(({ id }) => id !== review.id);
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

    const submitComment = (event: FormEvent<HTMLFormElement>, parentId?: string) => {
        event.preventDefault();
        if (!user) return requestLogin();
        const body = (parentId ? replyDraft : draft).trim();
        if (!body) return;
        save({ ...activity, comments: [
            { id: crypto.randomUUID(), author: user.displayName?.trim() || "라이더", ownerId: user.uid, body, date: new Date().toISOString(), parentId },
            ...activity.comments,
        ] });
        if (parentId) {
            setReplyDraft("");
            setReplyTo(null);
        } else {
            setDraft("");
            setExpanded(true);
        }
    };

    const commentContent = (comment: ReviewComment) => <>
        <span className="rider-review-comments__avatar" aria-hidden="true">{comment.author[0]}</span>
        <div>
            <strong>{comment.author}</strong>
            {comment.reviewAuthor && <span className="rider-review-comments__author">작성자</span>}{" "}
            <time dateTime={comment.date}>{comment.date.slice(0, 10).replaceAll("-", ".")}</time>
            <p>{comment.body}</p>
        </div>
    </>;

    return <article className="rider-review-detail">
        <div className="community-width rider-review-detail__breadcrumbs">
            <Link to="/">홈</Link> / <Link to="/community">라이더 커뮤니티</Link> / 자전거 사용후기
        </div>
        <div className="community-nav">
            <div className="community-nav__inner community-width">
                <nav aria-label="커뮤니티 메뉴">
                    <Link to="/community">전체</Link>
                    <Link to={riderReviewList} aria-current="page">자전거 사용후기</Link>
                    <Link to="/community?tab=store-reviews">매장 체험 후기</Link>
                    <Link to="/community?tab=stories">스토리 · 가이드</Link>
                    <Link to="/community?tab=athletes">선수</Link>
                </nav>
            </div>
        </div>
        <div className="community-width rider-review-detail__content">
            <div className="rider-review-detail__lead">
                <section className="rider-review-gallery" aria-label="자전거 사진">
                    <div className="rider-review-gallery__main" {...swipe}>
                        <img draggable={false} src={riderReviewImage(photos[photoIndex])} alt={`${review.model} 사진 ${photoIndex + 1}`} />
                        {photos.length > 1 && <>
                            <button type="button" aria-label="이전 사진" onClick={() => setPhotoIndex((photoIndex + photos.length - 1) % photos.length)}><ChevronLeft size={19} /></button>
                            <button type="button" aria-label="다음 사진" onClick={() => setPhotoIndex((photoIndex + 1) % photos.length)}><ChevronRight size={19} /></button>
                        </>}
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
                        <div className="rider-review-detail__badges"><span>{review.category}</span><span>예시 후기</span></div>
                        <p>{review.model}</p>
                        <h1>{review.title}</h1>
                        <div className="rider-review-detail__meta"><ReviewStars rating={review.rating} /><time dateTime={review.date}>{review.date.replaceAll("-", ".")}</time></div>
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
                    <p className="rider-review-detail__body">{review.body}</p>
                    <ul className="rider-review-detail__tags">{review.tags.map((tag) => <li key={tag}>#{tag}</li>)}</ul>
                    <button className="rider-review-button" type="button" aria-pressed={activity.helpful}
                        disabled={user === undefined}
                        onClick={() => user ? save({ ...activity, helpful: !activity.helpful }) : requestLogin()}>도움돼요 {review.helpful + Number(activity.helpful)}</button>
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
                <strong>매장 답변 예시</strong><p>후기 감사합니다. 다음 방문 때는 안장 높이와 클릿 위치도 같이 점검해 보세요.</p>
            </aside>}
            <section id="review-comments" className="rider-review-comments" aria-labelledby="review-comments-title">
                <header><h2 id="review-comments-title">댓글 <span>{entries.length}</span></h2>
                    <select aria-label="댓글 정렬" value={newestFirst ? "newest" : "oldest"} onChange={(e) => setNewestFirst(e.target.value === "newest")}><option value="oldest">오래된순</option><option value="newest">최신순</option></select>
                </header>
                {user ? <form onSubmit={submitComment}>
                    <label><textarea aria-label="댓글 내용" placeholder="궁금한 점이나 라이딩 경험을 남겨 보세요." maxLength={300} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} /><span>{draft.length} / 300</span></label>
                    <button className="rider-review-button rider-review-button--dark" type="submit" disabled={!draft.trim()}>등록</button>
                </form> : <button className="rider-review-button rider-review-button--dark" type="button"
                    disabled={user === undefined} onClick={requestLogin}>댓글 작성</button>}
                <p className="rider-review-comments__hint" role="status">{storageError ? "브라우저에 저장하지 못했어요. 새로고침하면 변경 사항이 사라질 수 있습니다." : "댓글과 도움돼요 표시는 이 브라우저에 저장됩니다."}</p>
                <ul>{comments.slice(0, expanded ? undefined : 3).map((comment) => {
                    const replies = entries.filter(({ parentId }) => parentId === comment.id);
                    return <li key={comment.id}>
                        {commentContent(comment)}
                        <div className="rider-review-comments__thread">
                            <button className="rider-review-button" type="button" disabled={user === undefined}
                                aria-expanded={replyTo === comment.id} onClick={() => {
                                    if (!user) return requestLogin();
                                    setReplyTo(replyTo === comment.id ? null : comment.id);
                                    setReplyDraft("");
                                }}>답글 작성</button>
                            {replyTo === comment.id && user && <form onSubmit={(event) => submitComment(event, comment.id)}>
                                <label><textarea aria-label="답글 내용" placeholder="답글을 남겨 보세요." maxLength={300}
                                    rows={2} value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} /></label>
                                <button className="rider-review-button rider-review-button--dark" type="submit" disabled={!replyDraft.trim()}>답글 등록</button>
                            </form>}
                            {replies.length > 0 && <ul aria-label="답글">{replies.map((reply) => {
                                const selected = helpfulReplies.includes(reply.id);
                                return <li key={reply.id}>
                                    {commentContent(reply)}
                                    <div className="rider-review-comments__thread">
                                        <button className="rider-review-button" type="button" disabled={user === undefined}
                                            aria-pressed={selected} onClick={() => {
                                                if (!user) return requestLogin();
                                                save({ ...activity, helpfulReplies: selected
                                                    ? helpfulReplies.filter((id) => id !== reply.id)
                                                    : [...helpfulReplies, reply.id] });
                                            }}>도움돼요 {Number(selected)}</button>
                                    </div>
                                </li>;
                            })}</ul>}
                        </div>
                    </li>;
                })}</ul>
                {comments.length > 3 && <button className="rider-review-button rider-review-button--dark rider-review-comments__more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "댓글 접기" : "댓글 더 보기"}</button>}
            </section>
            <dialog className="rider-review-comments__login-dialog" ref={loginPrompt} aria-labelledby="review-login-title">
                <h2 id="review-login-title">로그인이 필요해요</h2>
                <p>댓글이나 답글을 남기고 도움돼요를 누르려면 로그인해 주세요.</p>
                <div>
                    <form method="dialog"><button className="rider-review-button" type="submit">닫기</button></form>
                    <Link className="rider-review-button rider-review-button--dark" to="/login"
                        state={{ reviewId: review.id }}>로그인 페이지로 이동</Link>
                </div>
            </dialog>
            <nav className="rider-review-detail__neighbors" aria-label="이전 및 다음 후기">
                {neighboring.map((item, i) => item && <Link key={item.id} to={riderReviewPath(item.id)}><strong>{i === 0 ? "이전 후기" : "다음 후기"}</strong><span>{item.title} · {item.model}</span><time dateTime={item.date}>{item.date.replaceAll("-", ".")}</time></Link>)}
            </nav>
            <section className="rider-review-detail__related" aria-labelledby="related-rider-reviews">
                <header><h2 id="related-rider-reviews">다른 라이더 후기</h2><Link to={riderReviewList}>전체 보기</Link></header>
                <RiderReviewCards reviews={related} />
            </section>
            <div className="rider-review-detail__list-action">
                <Link className="rider-review-button" to={riderReviewList}>← 목록으로</Link>
            </div>
        </div>
    </article>;
}
