import { communityImages, officialCommunity } from "./community";

export const detailPhoto = (name: string) => `${communityImages}details/${name}.webp`;

export const demiProfile = {
    name: "데미 볼러링",
    country: "네덜란드",
    birthDate: "1996-11-15",
    instagram: "demivollering",
    specializedSince: 2025,
    title: "모든 것은\n꿈꾸는 것부터 시작",
    bio: [
        "사이클과 스피드 스케이팅, 꽃을 다루는 일까지 여러 길을 경험한 데미 볼러링은 2018년 자전거에 집중하기로 했습니다. 이후 투르 드 프랑스 팜므와 라 부엘타 페메니나에서 정상에 올랐습니다.",
        "2025년 FDJ United–Suez에서 스페셜라이즈드와 함께 새 시즌을 시작했습니다. 여성 선수들이 더 많은 관심과 기회를 얻도록 목소리를 내며 다음 세대 라이더에게 영감을 주고 있습니다.",
    ],
    results: [
        { years: "2021 · 2023 · 2026", race: "리에주–바스토뉴–리에주 팜므", result: "우승 3회" },
        { years: "2025", race: "유럽 로드 레이스 챔피언", result: "챔피언" },
        { years: "2023", race: "투르 드 프랑스 팜므", result: "챔피언" },
        { years: "2023", race: "아르덴 클래식", result: "3관왕" },
        { years: "2023 · 2025", race: "스트라데 비앙케", result: "우승 2회" },
        { years: "2024", race: "라 부엘타 페메니나", result: "챔피언" },
        { years: "2024", race: "투르 드 프랑스 알프 뒤에즈 스테이지", result: "스테이지 우승" },
        { years: "2026", race: "투어 오브 플랜더스", result: "우승" },
    ],
    gallery: [
        { image: detailPhoto("demi-race-climb"), alt: "관중 사이 오르막을 달리는 데미 볼러링", wide: true },
        { image: detailPhoto("demi-race-corner"), alt: "코너에서 몸을 낮춘 데미 볼러링", wide: false },
        { image: detailPhoto("demi-race-portrait"), alt: "데미 볼러링의 얼굴 클로즈업", wide: false },
    ],
};

export const radialStory = {
    id: "specialized-radial-mtb-tires",
    title: "새로운 스페셜라이즈드 래디얼 MTB 타이어를 만나보세요",
    subtitle: "스페셜라이즈드가 MTB 타이어 케이싱의 스위트 스팟을 찾아낸 방법",
    video: "https://stream.m.sanity-cdn.com/fxG024UT00CbxjXIUWg7oTmLtgZfA00K002swKhqJ31FUhA/720p.mp4",
    stats: [
        { value: "+30%", label: "지면과 맞닿는 고무 면적", detail: "같은 공기압 기준" },
        { value: "−30%", label: "방사 방향 강성", detail: "지형에 더 밀착" },
        { value: "−7%", label: "측면 강성", detail: "코너링 지지력 유지" },
    ],
    products: [
        {
            // 상품 데이터: src/data/radialTires.ts
            productId: "1000297914",
            name: "Butcher Grid Gravity Radial",
            placement: "앞 타이어 추천",
            summary: "깊은 트레드로 거친 지면을 잡아 주는 앞 타이어",
            image: detailPhoto("butcher-radial"),
            url: officialCommunity + "butcher-grid-gravity-radial-t9-tlr/p/1000297914",
        },
        {
            productId: "1000297900",
            name: "Eliminator Grid Gravity Radial",
            placement: "뒤 타이어 추천",
            summary: "구름 저항과 접지력의 균형을 잡은 뒤 타이어",
            image: detailPhoto("eliminator-radial"),
            url: officialCommunity + "eliminator-grid-gravity-radial-t7t9-tlr/p/1000297900",
        },
    ],
    faq: [
        {
            question: "래디얼 MTB 타이어는 기존과 다른 공기압을 써야 하나요?",
            answer: "스페셜라이즈드는 라이더가 평소 쓰는 공기압에서도 접지력을 높일 수 있도록 래디얼 케이싱을 설계했습니다.",
        },
        {
            question: "어떤 트레일과 지형에 가장 잘 맞나요?",
            answer: "부처와 일리미네이터의 그리드 그래비티 래디얼 케이싱은 바위나 뿌리가 많은 테크니컬 트레일을 고려해 설계됐습니다.",
        },
        {
            question: "라이딩 느낌도 달라지나요?",
            answer: "같은 공기압에서 더 넓은 면적이 지면에 닿아 울퉁불퉁한 길에서 타이어가 노면을 따라 움직이기 쉬워집니다.",
        },
        {
            question: "앞에는 부처, 뒤에는 일리미네이터를 써야 하나요?",
            answer: "두 타이어를 조합하면 앞바퀴의 코너링 접지력과 뒷바퀴의 구름성을 함께 고려할 수 있습니다. 라이딩 스타일에 맞춰 선택할 수 있습니다.",
        },
    ],
};

export const athleteProfiles: Partial<Record<string, {
    title: string;
    bio: string[];
    results: { race: string; years: string; result: string }[];
}>> = {
    "lotte-kopecky": {
        title: "로드와 트랙을 넘나드는 올라운더",
        bio: ["로테 코페키는 로드와 트랙 모두에서 활약하는 벨기에 선수입니다. 자갈길과 짧고 가파른 오르막이 섞인 클래식 레이스에서도 여러 차례 우승했습니다."],
        results: [
            { race: "여자 엘리트 로드 세계선수권", years: "2023 · 2024", result: "우승" },
            { race: "투어 오브 플랜더스", years: "2022 · 2023 · 2025", result: "우승" },
            { race: "스트라데 비앙케", years: "2022 · 2024", result: "우승" },
        ],
    },
    "loic-bruni": {
        title: "다운힐 월드컵에서 쌓아 올린 기록",
        bio: ["로익 브루니는 프랑스의 다운힐 선수입니다. 주니어 세계선수권에서 우승한 뒤 엘리트 부문에서도 세계선수권과 월드컵 종합 우승을 여러 차례 차지했습니다."],
        results: [
            { race: "UCI 엘리트 다운힐 세계선수권", years: "2015 · 2017 · 2018 · 2019 · 2022", result: "우승" },
            { race: "UCI 엘리트 다운힐 월드컵", years: "2019 · 2021 · 2023 · 2024", result: "종합 우승" },
        ],
    },
};

export const storyBodySections: Partial<Record<string, readonly { id: string; name: string; text: string }[]>> = {
    "best-road-bikes": [
        { id: "ride-style", name: "라이딩 목적부터 정하기", text: "레이스와 빠른 그룹 라이딩이 목표라면 타막처럼 속도를 중시한 모델을 살펴보세요. 거친 포장도로를 오래 달린다면 루베의 안정적인 자세와 승차감이 더 잘 맞을 수 있습니다." },
        { id: "road-bike-models", name: "입문과 장거리 주행에 맞는 모델", text: "첫 로드 자전거로는 알레처럼 접근성이 좋은 알루미늄 모델을 고려할 수 있습니다. 장거리에서도 가벼운 주행 감각을 선호한다면 에이토스 2도 비교해 보세요." },
    ],
    "demo-11-creator-story": [
        { id: "demo-prototype", name: "모건 힐에서 시작된 프로토타입", text: "Demo 11 개발은 스페셜라이즈드의 모건 힐 혁신 센터에서 시작됐습니다. 팀은 시제품을 만들고 실제 다운힐 레이스에서 얻은 피드백을 다음 설계에 반영했습니다." },
        { id: "demo-racing", name: "선수와 개발팀이 함께 만든 자전거", text: "로익 브루니와 핀 아일스는 레이스 현장에서 자전거를 타며 연구개발팀과 개선점을 공유했습니다. 공식 영상은 실험 단계의 시제품이 월드컵 무대에 오르기까지의 과정을 다룹니다." },
    ],
};
