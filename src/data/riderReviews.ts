export const riderReviewList = "/community?tab=rider-reviews";
export const riderReviewPath = (id: string) => `/community/reviews/${id}`;
export const riderReviewImage = (path: string) => /^(data:|https?:|\/)/.test(path) ? path : `${import.meta.env.BASE_URL}images/${path}`;

const sampleRiderReviews = [
    {
        id: "tarmac-climb", productId: "4293533", model: "S-Works Tarmac SL9", category: "로드", rating: 5, date: "2026-11-21",
        title: "업힐에서 확실히 가벼워진 게 느껴져요", image: "products/tarmac-sl9/silver-side.webp", second: "products/tarmac-sl9/silver-front-three-quarter.webp",
        body: "기존에 타던 알루미늄 로드에서 바꾼 뒤 첫 오르막부터 차이가 느껴졌어요. 페달을 밟으면 바로 앞으로 나아가는 느낌이고, 매장에서 자세를 맞춘 뒤에는 장거리에서도 편했습니다.",
        rider: ["175cm", "81cm", "54", "3년", "주 3회", "남산 · 북악 업힐"], scores: [5, 5, 4], fit: "정사이즈",
        tags: ["업힐", "경량", "피팅만족"], helpful: 12,
    },
    {
        id: "demo-downhill", productId: "4293955", model: "S-Works Demo 11", category: "산악", rating: 5, date: "2026-11-09",
        title: "다운힐 코너에서 자신감이 달라졌어요", image: "customize/demo-11-side.webp", second: "customize/demo-11-preview.webp",
        body: "돌이 많은 코너에서 앞바퀴 방향을 잡기 편했어요. 첫날에는 브레이크 타이밍을 익히면서 짧은 코스 위주로 반복해서 탔습니다.",
        rider: ["179cm", "83cm", "S3", "5년", "주 2회", "다운힐 파크"], scores: [5, 4, 5], fit: "정사이즈", tags: ["다운힐", "코너링"], helpful: 4,
    },
    {
        id: "tarmac-comp-first", productId: "4293529", model: "Tarmac SL9 Comp", category: "로드", rating: 4, date: "2026-11-06",
        title: "첫 카본 로드로 고민 없이 추천해요", image: "products/tarmac-sl9/comp.webp",
        body: "하천길에서 40km 정도 타 봤어요. 처음에는 자세가 낯설었는데 안장 높이를 조정하고 나니 긴 구간에서도 페달을 밟기 편했습니다.",
        rider: ["169cm", "77cm", "49", "1년", "주 2회", "하천 자전거길"], scores: [4, 4, 5], fit: "정사이즈", tags: ["입문", "주말 라이딩"], helpful: 3,
    },
    {
        id: "tarmac-s-level-ride", productId: "4293534", model: "Tarmac SL9 S-Level", category: "로드", rating: 5, date: "2026-11-03",
        title: "블루 포인트와 빠른 반응이 마음에 들어요", image: "products/tarmac-sl9/s-level.webp",
        body: "평소 타던 코스에서 짧은 오르막과 평지를 번갈아 타 봤어요. 속도를 다시 올릴 때 반응이 빠르고 내리막에서도 자세를 잡기 편했어요.",
        rider: ["182cm", "86cm", "56", "4년", "주 3회", "포장도로 · 업힐"], scores: [4, 5, 5], fit: "정사이즈", tags: ["로드", "가속"], helpful: 6,
    },
    {
        id: "crux-gravel", productId: "4294829", model: "Crux 5 S-Level", category: "그래블", rating: 4, date: "2026-10-30",
        title: "포장길이 끝나도 계속 달릴 수 있어 좋았어요", image: "customize/crux-5-side.webp", second: "customize/crux-5-preview.webp",
        body: "잘 다져진 흙길에서 타이어가 안정적으로 느껴졌어요. 다음에는 타이어 공기압을 조금 바꿔 같은 코스를 비교해 보려고 합니다.",
        rider: ["173cm", "80cm", "52", "2년", "주 1회", "임도 · 비포장"], scores: [5, 4, 4], fit: "정사이즈", tags: ["그래블", "임도"], helpful: 2,
    },
] as const;

export type RiderReview = { id: string; productId: string; model: string; category: string; rating: number; date: string; title: string; image: string; second?: string; photos?: string[]; body: string; rider: readonly string[]; scores: readonly number[]; fit: string; tags: readonly string[]; helpful: number; author?: string; ownerId?: string; };
export const riderReviews: readonly RiderReview[] = sampleRiderReviews;
export function getRiderReviews(): RiderReview[] {
    try { const items = JSON.parse(localStorage.getItem("specialized-rider-reviews") ?? "[]") as RiderReview[]; return [...items, ...riderReviews]; } catch { return [...riderReviews]; }
}
export function saveRiderReview(review: RiderReview) {
    localStorage.setItem("specialized-rider-reviews", JSON.stringify([review, ...getRiderReviews().filter(item => !riderReviews.some(sample => sample.id === item.id))]));
}

export function removeRiderReview(id: string, uid: string) {
    const saved = getRiderReviews().filter((item) => !riderReviews.some((sample) => sample.id === item.id));
    localStorage.setItem("specialized-rider-reviews", JSON.stringify(saved.filter((item) => item.id !== id || item.ownerId !== uid)));
}
