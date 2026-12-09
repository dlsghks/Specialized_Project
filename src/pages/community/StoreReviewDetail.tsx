import { ReviewNeighbors } from "../../components/community/ReviewNeighbors";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { BrowseLink } from "../../components/ui/BrowseLink";
import { useHorizontalSwipe } from "../../hooks/useHorizontalSwipe";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { User } from "firebase/auth";
import { getStoreReviews, storeChoices, storeReviewList, storeReviewPath, type StoreReview } from "../../data/storeReviews";
import { StoreReviewCards } from "../../components/community/StoreReviews";
import { ReviewStars } from "../../components/community/RiderReviews";
import { ReportButton, ReviewComments } from "../../components/community/ReviewComments";
import { readActivity, type ReviewActivity } from "../../components/community/reviewActivity";
import { NotFound } from "../errors/NotFound";
import "../../styles/pages/Community.scss";
import "../../styles/pages/ReviewWrite.scss";

const scoreFields = ["직원 응대 · 서비스", "매장 분위기 · 시설", "자전거 · 제품 상담", "기타 방문 경험"];

export function StoreReviewDetail() {
    const { id } = useParams();
    const review = getStoreReviews().find((item) => item.id === id);
    return review ? <Detail key={review.id} review={review} /> : <NotFound />;
}

function Detail({ review: r }: { review: StoreReview }) {
    const [photo, setPhoto] = useState(0);
    const [user, setUser] = useState<User | null | undefined>();
    const navigate = useNavigate();
    const key = "store-review-activity:" + r.id;
    const [activity, setActivity] = useState(() => readActivity(key));
    const [storageError, setStorageError] = useState(false);
    const photos = r.photos.length ? r.photos : [r.image];
    const swipe = useHorizontalSwipe(offset => setPhoto(current => (current + offset + photos.length) % photos.length), photos.length > 1);
    const all = getStoreReviews().sort((a, b) => b.date.localeCompare(a.date));
    const index = all.findIndex((item) => item.id === r.id);
    const related = all.filter((item) => item.id !== r.id).slice(0, 4);
    const store = storeChoices.find(({ name }) => name === r.store);
    // 예시 후기는 작성자 정보가 없어 시안의 기본값을 보여줌
    const author = r.author ?? (r.ownerId ? undefined : "홍길동");

    useEffect(() => {
        if (location.hash === "#review-comments") document.getElementById("review-comments")?.scrollIntoView();
        else window.scrollTo(0, 0);
        let active = true;
        let stop: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (active) stop = auth.onAuthStateChanged(setUser, () => setUser(null));
        }).catch(() => {
            if (active) setUser(null);
        });
        return () => {
            active = false;
            stop?.();
        };
    }, []);

    const requestLogin = () => navigate("/login", { state: { returnTo: storeReviewPath(r.id) + "#review-comments" } });
    const save = (next: ReviewActivity) => {
        setActivity(next);
        try {
            localStorage.setItem(key, JSON.stringify(next));
            setStorageError(false);
        } catch {
            setStorageError(true);
        }
    };
    const shared = { activity, save, user, requestLogin };

    const [previous, next] = [all[index - 1], all[index + 1]].map((item) => item && ({
        to: storeReviewPath(item.id), title: item.title, subject: item.store, date: item.date,
        displayDate: item.date.slice(0, 10).replaceAll("-", "."),
    }));
    return <article className="rider-review-detail store-review-detail">
        <Breadcrumbs className="community-width rider-review-detail__breadcrumbs" items={[{ label: "라이더 커뮤니티", to: "/community" }, { label: "매장 체험 후기", to: storeReviewList }]} />
        <div className="community-width rider-review-detail__content">
            <div className="rider-review-detail__lead">
                <section className="rider-review-gallery" aria-label="매장 사진">
                    <div className="rider-review-gallery__main" {...swipe}>
                        <img draggable={false} src={photos[photo]} alt={`${r.store} 사진 ${photo + 1}`} />
                        <span aria-live="polite">{photo + 1} / {photos.length}</span>
                    </div>
                    {photos.length > 1 && <div className="rider-review-gallery__thumbs">
                        {photos.map((src, i) => <button key={i} type="button" aria-label={`사진 ${i + 1} 보기`} aria-pressed={i === photo} onClick={() => setPhoto(i)}>
                            <img src={src} alt="" />
                        </button>)}
                    </div>}
                </section>
                <div className="rider-review-detail__copy">
                    <header>
                        <div className="rider-review-detail__badges"><span>매장 방문</span><span>방문 인증</span></div>
                        <p>{r.store}</p>
                        <h1>{r.title}</h1>
                        <div className="rider-review-detail__meta"><ReviewStars rating={r.rating} /><span>{author && `${author} · `}<time dateTime={r.date}>{r.date.slice(0, 10).replaceAll("-", ".")}</time></span></div>
                    </header>
                    <section className="rider-review-detail__profile" aria-labelledby="review-visit-info">
                        <h2 id="review-visit-info">방문 정보</h2>
                        <dl>{[["방문일", r.date.slice(0, 10).replaceAll("-", ".")], ["방문 목적", r.visit], ["상담 시간", r.consultTime], ["방문 형태", r.visitType], ["구매 여부", r.purchase], ["재방문 의사", r.revisit]].map(([field, value]) =>
                            <div key={field}><dt>{field}</dt><dd>{value || "미입력"}</dd></div>)}</dl>
                    </section>
                    <section className="rider-review-detail__scores" aria-labelledby="review-scores">
                        <h2 id="review-scores">항목별 만족도</h2>
                        {scoreFields.map((field, i) => {
                            const score = r.sample ? r.scores[i] : Math.round((r.scores[i] || 0) * 5 / 4);
                            return <div className="rider-review-detail__score" key={field}>
                                <span>{field}</span><span className="rider-review-detail__bars" aria-hidden="true">
                                    {[1, 2, 3, 4, 5].map((bar) => <i key={bar} data-filled={bar <= score} />)}
                                </span><strong aria-label={`5점 만점에 ${score}점`}>{score}.0</strong>
                            </div>;
                        })}
                    </section>
                    <div className="rider-review-detail__story">
                        <p className="rider-review-detail__body">{r.body}</p>
                        <ul className="rider-review-detail__tags">{r.tags.map((tag) => <li key={tag}>#{tag}</li>)}</ul>
                    </div>
                    <div className="rider-review-detail__actions">
                        <button className="rider-review-button" type="button" aria-pressed={activity.helpful} disabled={user === undefined}
                            onClick={() => user ? save({ ...activity, helpful: !activity.helpful }) : requestLogin()}>도움돼요 {r.helpful + Number(activity.helpful)}</button>
                        <ReportButton {...shared} id="review" label="이 후기 신고" />
                    </div>
                    {/* 방문한 매장: 이미지 230×140 + 매장명 · 주소 · 영업시간 + 버튼 */}
                    <aside className="rider-review-detail__product store-review-detail__store">
                        <img src={r.image} alt="" loading="lazy" />
                        <div><small>방문한 매장</small><h2>{r.store}</h2>
                            {store && <p>{store.address} · {store.hours}</p>}
                            <Link className="rider-review-button rider-review-button--dark" to={`/dealers?${new URLSearchParams({ store: r.store, ...(store?.address ? { address: store.address } : {}) })}`}>매장 정보 보기</Link>
                            <Link className="rider-review-button" to="/dealers/reserve" state={{ store: { name: r.store, address: store?.address ?? "" } }}>방문 예약</Link>
                        </div>
                    </aside>
                </div>
            </div>
            {r.sample && <aside className="rider-review-detail__reply">
                <div><strong>{r.store} 답변</strong><time dateTime={r.date}>{r.date.slice(0, 10).replaceAll("-", ".")}</time></div>
                <p>소중한 후기 감사합니다. 피팅 후 불편한 점이 생기면 언제든 다시 방문해 주세요. 구매 고객은 재피팅도 무상으로 도와드리고 있습니다.</p>
            </aside>}
            <ReviewComments {...shared} storageError={storageError} />
            <ReviewNeighbors previous={previous} next={next} />
            <section className="rider-review-detail__related" aria-labelledby="related-store-reviews">
                <header><h2 id="related-store-reviews">다른 매장 방문 후기</h2><BrowseLink to={`${storeReviewList}#community-menu`} accessibleLabel="전체 보기: 매장 체험 후기" /></header>
                <StoreReviewCards reviews={related} />
            </section>
        </div>
    </article>;
}
