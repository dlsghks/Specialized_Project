import { useState } from "react";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import "../../styles/components/community/StoreReviews.scss";

// Preview content for the community UI. Replace with submitted reviews before publishing real ratings.
const reviews = [
    { id: "seoul-fit", region: "서울", store: "서울 체험점 A", visit: "사이즈 상담", rating: 5, date: "2026-11-27", title: "두 사이즈를 비교해 볼 수 있었어요", body: "같은 모델의 두 사이즈를 번갈아 타 봤어요. 핸들까지 손이 닿는 거리와 페달링 자세의 차이를 설명해 줘서 어떤 쪽이 편한지 알 수 있었어요." },
    { id: "gyeonggi-ride", region: "경기", store: "경기 체험점 B", visit: "시승", rating: 4, date: "2026-11-23", title: "출퇴근길을 생각하며 전기 자전거를 탔어요", body: "보조 단계를 바꿔 보면서 출발할 때와 오르막에서의 차이를 느꼈어요. 다음에 방문할 때는 타고 싶은 모델의 시승 가능 여부를 먼저 확인하려고 해요." },
    { id: "busan-service", region: "부산", store: "부산 체험점 C", visit: "정비 상담", rating: 5, date: "2026-11-19", title: "변속 소리의 원인을 설명해 줬어요", body: "어느 기어에서 소리가 나는지 같이 확인했어요. 점검이 필요한 부분과 집에서 할 수 있는 관리 방법을 구분해서 알려줘서 이해하기 쉬웠어요." },
    { id: "seoul-gear", region: "서울", store: "서울 체험점 A", visit: "장비 착용", rating: 4, date: "2026-11-15", title: "헬멧을 직접 써 보고 골랐어요", body: "비슷한 크기라도 모델에 따라 압박이 느껴지는 위치가 달랐어요. 평소에 쓰는 고글도 함께 착용해 보니 조합을 고르기 편했어요." },
    { id: "gyeonggi-family", region: "경기", store: "경기 체험점 B", visit: "아동 자전거 상담", rating: 5, date: "2026-11-12", title: "아이가 직접 올라타 보고 결정했어요", body: "발이 땅에 얼마나 닿는지, 손이 브레이크에 편하게 닿는지 확인했어요. 안장 높이도 바꿔 보면서 아이가 편해하는 자세를 찾았어요." },
    { id: "busan-gravel", region: "부산", store: "부산 체험점 C", visit: "모델 상담", rating: 4, date: "2026-11-08", title: "자주 달리는 길부터 이야기했어요", body: "포장도로와 비포장길을 어느 정도씩 타는지 이야기한 뒤 타이어 폭과 자세가 다른 모델을 비교했어요." },
] as const;

const regions = ["전체", ...new Set(reviews.map(({ region }) => region))];

export function StoreReviews() {
    const [region, setRegion] = useState("전체");
    const [sort, setSort] = useState("newest");
    const visible = reviews.filter((review) => region === "전체" || review.region === region)
        .sort((a, b) => (sort === "rating" ? b.rating - a.rating : 0) || b.date.localeCompare(a.date));

    return (
        <section className="store-reviews" aria-labelledby="store-reviews-title">
            <header className="store-reviews__header">
                <div>
                    <h2 id="store-reviews-title">매장별 체험 후기</h2>
                    <p>화면 예시입니다. 아래 지점명, 별점, 후기는 모두 가상 데이터입니다.</p>
                </div>
                <Link to="/dealers">대리점 찾기 <ArrowRight size={17} aria-hidden="true" /></Link>
            </header>
            <div className="store-reviews__toolbar">
                <div className="store-reviews__regions" role="group" aria-label="후기 지역">
                    {regions.map((name) => <button key={name} type="button" aria-pressed={region === name} onClick={() => setRegion(name)}>{name}</button>)}
                </div>
                <div className="store-reviews__sort">
                    <span aria-live="polite">예시 후기 {visible.length}개</span>
                    <select aria-label="매장 후기 정렬" value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="newest">최신순</option>
                        <option value="rating">별점 높은 순</option>
                    </select>
                </div>
            </div>
            <ul className="store-reviews__grid">
                {visible.map((review) => (
                    <li key={review.id}>
                        <article className="store-review">
                            <div className="store-review__meta">
                                <p><MapPin size={15} aria-hidden="true" />{review.region} · {review.store}</p>
                                <span>{review.visit}</span>
                            </div>
                            <div className="store-review__rating">
                                <span className="store-review__stars" aria-hidden="true">
                                    {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={15} fill={star <= review.rating ? "currentColor" : "none"} />)}
                                </span>
                                <span aria-label={`5점 만점에 ${review.rating}점`}>{review.rating}.0</span>
                            </div>
                            <h3>{review.title}</h3>
                            <p className="store-review__body">{review.body}</p>
                            <time dateTime={review.date}>{review.date.replaceAll("-", ".")}</time>
                        </article>
                    </li>
                ))}
            </ul>
        </section>
    );
}
