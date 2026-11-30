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
            name: "Butcher Grid Gravity Radial",
            placement: "앞 타이어 추천",
            summary: "깊은 트레드로 거친 지면을 잡아 주는 앞 타이어",
            image: detailPhoto("butcher-radial"),
            url: officialCommunity + "butcher-grid-gravity-radial-t9-tlr/p/1000297914",
        },
        {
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
