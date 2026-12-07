export const riderReviewList = "/community?tab=rider-reviews";
export const riderReviewPath = (id: string) => `/community/reviews/${id}`;
export const riderReviewImage = (path: string) => /^(data:|https?:|\/)/.test(path) ? path : `${import.meta.env.BASE_URL}images/${path}`;

const sampleRiderReviews = [
    {
        id: "tarmac-climb", productId: "4293533", model: "S-Works Tarmac SL9", category: "로드", rating: 5, date: "2026-11-21",
        title: "업힐에서 확실히 가벼워진 게 느껴져요", image: "community/reviews/s-works-tarmac-sl9.jpg", second: "products/tarmac-sl9/silver-front-three-quarter.webp",
        body: "기존에 타던 알루미늄 로드에서 바꾼 뒤 첫 오르막부터 차이가 느껴졌어요. 페달을 밟으면 바로 앞으로 나아가는 느낌이고, 매장에서 자세를 맞춘 뒤에는 장거리에서도 편했습니다.",
        rider: ["175cm", "81cm", "54", "3년", "주 3회", "남산 · 북악 업힐"], scores: [5, 5, 4], fit: "정사이즈",
        tags: ["업힐", "경량", "피팅만족"], helpful: 12,
    },
    {
        id: "demo-downhill", productId: "4293955", model: "S-Works Demo 11", category: "산악", rating: 5, date: "2026-11-09",
        title: "다운힐 코너에서 자신감이 달라졌어요", image: "community/reviews/s-works-demo-11.jpg", second: "customize/demo-11-preview.webp",
        body: "돌이 많은 코너에서 앞바퀴 방향을 잡기 편했어요. 첫날에는 브레이크 타이밍을 익히면서 짧은 코스 위주로 반복해서 탔습니다.",
        rider: ["179cm", "83cm", "S3", "5년", "주 2회", "다운힐 파크"], scores: [5, 4, 5], fit: "정사이즈", tags: ["다운힐", "코너링"], helpful: 4,
    },
    {
        id: "tarmac-comp-first", productId: "4293529", model: "Tarmac SL9 Comp", category: "로드", rating: 4, date: "2026-11-06",
        title: "첫 카본 로드로 고민 없이 추천해요", image: "community/reviews/tarmac-sl9-comp.jpg",
        body: "하천길에서 40km 정도 타 봤어요. 처음에는 자세가 낯설었는데 안장 높이를 조정하고 나니 긴 구간에서도 페달을 밟기 편했습니다.",
        rider: ["169cm", "77cm", "49", "1년", "주 2회", "하천 자전거길"], scores: [4, 4, 5], fit: "정사이즈", tags: ["입문", "주말 라이딩"], helpful: 3,
    },
    {
        id: "tarmac-s-level-ride", productId: "4293534", model: "Tarmac SL9 S-Level", category: "로드", rating: 5, date: "2026-11-03",
        title: "블루 포인트와 빠른 반응이 마음에 들어요", image: "community/reviews/tarmac-sl9-s-level.jpg",
        body: "평소 타던 코스에서 짧은 오르막과 평지를 번갈아 타 봤어요. 속도를 다시 올릴 때 반응이 빠르고 내리막에서도 자세를 잡기 편했어요.",
        rider: ["182cm", "86cm", "56", "4년", "주 3회", "포장도로 · 업힐"], scores: [4, 5, 5], fit: "정사이즈", tags: ["로드", "가속"], helpful: 6,
    },
    {
        id: "crux-gravel", productId: "4294829", model: "Crux 5 S-Level", category: "그래블", rating: 4, date: "2026-10-30",
        title: "포장길이 끝나도 계속 달릴 수 있어 좋았어요", image: "community/reviews/s-works-crux-5-ltd.jpg", second: "customize/crux-5-preview.webp",
        body: "잘 다져진 흙길에서 타이어가 안정적으로 느껴졌어요. 다음에는 타이어 공기압을 조금 바꿔 같은 코스를 비교해 보려고 합니다.",
        rider: ["173cm", "80cm", "52", "2년", "주 1회", "임도 · 비포장"], scores: [5, 4, 4], fit: "정사이즈", tags: ["그래블", "임도"], helpful: 2,
    },
    // 시안용 샘플 문구(엑셀 2 · 3 · 8번) — 카탈로그에 없는 모델은 productId 비워 둠
    {
        id: "tarmac-ltd-color", productId: "", model: "S-Works Tarmac SL9 LTD", category: "로드", rating: 5, date: "2026-11-18",
        title: "보는 순간 결정했어요, 색감이 실물이 더 예뻐요", image: "community/reviews/s-works-tarmac-sl9-ltd.jpg",
        body: "사진으로만 보다가 매장에서 실물 보고 바로 결정했습니다. 레드 컬러가 빛 받는 각도마다 다르게 보여서 라이딩 나가면 꼭 한 번씩 질문받아요. 한정판이라 관리에 더 신경 쓰게 되네요.",
        rider: ["—", "—", "—", "—", "—", "—"], scores: [5, 5, 5], fit: "미입력", tags: ["한정판", "컬러"], helpful: 0,
    },
    {
        id: "aethos-granfondo", productId: "4221563", model: "S-Works Aethos 2", category: "로드", rating: 5, date: "2026-11-15",
        title: "주말 그란폰도용으로 만족스럽습니다", image: "community/reviews/s-works-aethos-2.jpg",
        body: "에어로보다는 편안하고 가벼운 자전거를 찾다가 선택했어요. 노면 진동이 덜 올라와서 100km 넘게 타도 손목과 허리가 덜 피곤합니다. 디자인이 깔끔해서 오래 질리지 않을 것 같아요.",
        rider: ["—", "—", "—", "—", "—", "—"], scores: [5, 5, 5], fit: "미입력", tags: ["그란폰도", "장거리"], helpful: 0,
    },
    {
        id: "creo-commute", productId: "", model: "Turbo Creo 2 Comp E5", category: "로드", rating: 5, date: "2026-10-30",
        title: "출퇴근 거리가 부담이 없어졌어요", image: "community/reviews/turbo-creo-2-comp-e5.jpg",
        body: "왕복 30km 출퇴근이 부담돼서 전기 로드로 바꿨어요. 겉보기엔 일반 로드랑 거의 비슷해서 좋고, 맞바람 부는 날에도 땀을 덜 흘리고 도착합니다. 운동량은 내가 조절할 수 있어서 주말 라이딩에도 잘 씁니다.",
        rider: ["—", "—", "—", "—", "—", "—"], scores: [5, 5, 5], fit: "미입력", tags: ["출퇴근", "전기 로드"], helpful: 0,
    },
] as const;

export type RiderReview = { id: string; productId: string; model: string; category: string; rating: number; date: string; title: string; image: string; second?: string; photos?: string[]; body: string; rider: readonly string[]; scores: readonly number[]; fit: string; tags: readonly string[]; helpful: number; author?: string; store?: string; ownerId?: string; };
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
