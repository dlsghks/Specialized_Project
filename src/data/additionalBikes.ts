import type { Product } from "./productTypes";

const cdn = "https://resources.specialized.com/media-libraries/mleF1gIlpsGs/images/containers/";
const official = "https://www.specialized.com/kr/ko/";
const photos = [
    ["3DKz5evvaqyPDRwL4VDCHbQe21d/95426-52_DIVERGE-E5-COMP-SHDWSIL-FJDMET_HERO-PDP.webp", "3DKz5VyNaoaFXKMOr8b1hP3r5Cg/95426-52_DIVERGE-E5-COMP-SHDWSIL-FJDMET_FDSQ.webp", "3DKz5aCzpuDVmeZFLV3orouv2Vp/95426-52_DIVERGE-E5-COMP-SHDWSIL-FJDMET_RDSQ.webp"],
    ["3EjCL5BLW5nDHcP02zYmzXPMPwE/91827-55_ROCKHOPPER-COMP-KH-SHDWSIL-SILDST-M---29_HERO-PDP.webp", "3EjCLCQ95IFdBFAOisGpKIgebtD/91827-55_ROCKHOPPER-COMP-KH-SHDWSIL-SILDST-M---29_FDSQ.webp", "3EjCL7HuCN4IhckCAbCIwb06i6m/91827-55_ROCKHOPPER-COMP-KH-SHDWSIL-SILDST-M---29_RDSQ.webp"],
    ["3DKu2GjGhCY2PtAPrbEnZcof2di/92422-70_SIRRUS-X-30-MRN-BLK-BLKREFL_HERO.webp", "3DKu21nhjm1V4OWDMj6CFO8psbu/92422-70_SIRRUS-X-30-MRN-BLK-BLKREFL_FDSQ.webp", "3DKu2kvUe6JdYgVLywDCxsLcnW5/92422-70_SIRRUS-X-30-MRN-BLK-BLKREFL_RDSQ.webp"],
    ["3DKvnYVFXuRP17dcJrM7chNx8mx/93927-51_VADO-SL-40-2-GUN-AGVE_HERO-PDP.webp", "3DKvnCfcUmVfhPYdfUwaLZ6g3Uj/93927-51_VADO-SL-40-2-GUN-AGVE_FDSQ.webp", "3DKvnJqGhg4FrENqs7g6kURuTwq/93927-51_VADO-SL-40-2-GUN-AGVE_RDSQ.webp"],
];
const angles = ["측면", "앞 사선", "뒤 사선"];

const models = [
    {
        id: "4223512", name: "Diverge 4 Comp Alloy", category: "그래블", model: "Diverge", price: 2_900_000,
        color: "Satin Shadow Silver / Fjord Metallic", swatch: "#737c80", sizes: ["49", "52", "54", "56"],
        path: "diverge-4-comp-alloy-sram-apex/p/4223512?color=5459909-4223512",
        specs: [["프레임", "E5 프리미엄 알루미늄"], ["서스펜션", "Future Shock 3.1"], ["구동계", "SRAM Apex Eagle 1×12"], ["휠", "DT Swiss G540"], ["수납", "SWAT 3.0"]],
    },
    {
        id: "4263610", name: "Rockhopper Comp", category: "산악", model: "Rockhopper", price: 1_290_000,
        color: "Satin Shadow Silver / Silver Dust", swatch: "#737b80", sizes: ["XS - 27.5", "S - 29", "M - 29", "L - 29", "XL - 29"],
        path: "rockhopper-comp/p/4263610?color=5479013-4263610",
        specs: [["프레임", "A1 프리미엄 알루미늄"], ["포크", "RockShox Judy Solo Air"], ["휠 규격", "XS: 27.5인치 · S–XL: 29인치"]],
    },
    {
        id: "sirrus-x", name: "Sirrus X 3.0", category: "액티브", model: "Sirrus", price: 990_000,
        color: "Satin Maroon / Black", swatch: "#513135", sizes: ["XS", "S"],
        path: "시러스-x-30-sirrus-x-30/p/216899?color=349820-216899",
        specs: [["용도", "출퇴근 · 일상 라이딩"], ["프레임", "A1 알루미늄"], ["구동계", "microSHIFT Advent X 1×10"]],
    },
    {
        id: "turbo-vado", name: "Turbo Vado SL 2 4.0", category: "액티브", model: "Turbo Vado", group: "E-Bikes", price: 5_900_000,
        color: "Satin Gun Metal / Agave Grey", swatch: "#505953", sizes: ["S", "M"],
        path: "turbo-vado-sl-2-40/p/4295057?color=5470834-4295057",
        specs: [["용도", "전기 하이브리드 · 출퇴근"], ["모터", "Specialized SL 1.2"], ["배터리", "520Wh"]],
    },
] as const;

const divergeSportPath = official + "diverge-4-sport-alloy-shimano-cues/p/4223511?color=5459925-4223511";
const divergeSportPhotos = [
    "3DKz76LLUHPhr3OZT5laenggsrH/95426-63_DIVERGE-E5-SPORT-DKNVY-DLMMET_HERO-PDP.webp",
    "3DKz74EvdDmoPqgTiLxL0q5Aodn/95426-63_DIVERGE-E5-SPORT-DKNVY-DLMMET_FDSQ.webp",
    "3DKz7BBwmcgh2BZupNMyLhT2JuR/95426-63_DIVERGE-E5-SPORT-DKNVY-DLMMET_RDSQ.webp",
].map((path, index) => ({
    label: angles[index],
    image: `${cdn}${path}?bg=efefef&crop=focalpoint&fit=fill&h=1125&w=2000&q=85&fm=webp`,
    thumbnail: `${cdn}${path}?bg=efefef&crop=focalpoint&fit=fill&h=135&w=240&q=78&fm=webp`,
}));
const divergeSportSizes = ["52", "54", "56", "58"];

export const additionalBikes: Product[] = [...models.map((bike, index) => {
    const gallery = photos[index].map((path, angle) => ({
        label: angles[angle],
        image: `${cdn}${path}?fit=max&w=2200&q=90`,
        thumbnail: `${cdn}${path}?fit=max&w=240&q=78`,
    }));
    return {
        id: bike.id, name: bike.name, category: bike.category, model: bike.model,
        group: "group" in bike ? bike.group : "자전거", price: bike.price,
        image: gallery[0].image,
        filters: { 사이즈: bike.sizes },
        page: {
            pickupOnly: true,
            sizes: bike.sizes.map((value) => ({ value })),
            colors: [{ name: bike.color, swatch: bike.swatch, gallery }],
            purchaseUrl: official + bike.path,
            highlights: bike.specs.slice(0, 2),
            specifications: bike.specs,
        },
    };
}), {
    id: "4223511", name: "Diverge 4 Sport Alloy", category: "그래블", model: "Diverge", group: "자전거",
    grade: "Sport", price: 2_300_000, image: divergeSportPhotos[0].image,
    filters: { 사이즈: divergeSportSizes, 소재: ["알루미늄"], 브랜드: ["시마노"], 컬러: ["파란색"] },
    page: {
        badge: "단독 상품", subtitle: "Shimano CUES", pickupOnly: true, officialPriceReference: true,
        purchaseUrl: divergeSportPath,
        sizes: divergeSportSizes.map((value) => ({ value })),
        colors: [{ name: "Gloss Dark Navy", swatch: "#202c45", gallery: divergeSportPhotos }],
        intro: {
            title: "Diverge 4 Alloy", subtitle: "그래블 레이스부터 긴 여행까지",
            description: "E5 알루미늄 프레임에 Future Shock 3.1과 다운튜브 수납공간을 더했어요. 700 × 45mm 타이어와 Shimano CUES 11단 구동계로 포장도로에서 비포장길까지 이어 달릴 수 있어요.",
        },
        highlights: [["용도", "그래블 · 어드벤처"], ["프레임", "E5 알루미늄"], ["타이어", "Tracer TLR 700 × 45mm"], ["포크", "FACT 카본 · Future Shock 3.1"], ["구동계", "Shimano CUES · 11단"], ["브레이크", "Shimano CUES 유압 디스크"]],
        specifications: [["프레임", "E5 알루미늄 · 다운튜브 수납공간"], ["포크 / 서스펜션", "FACT 카본 · Future Shock 3.1"], ["구동계", "Shimano CUES · 11단"], ["카세트", "Shimano CUES 11단 · 11–50T"], ["브레이크", "Shimano CUES 유압 디스크"], ["타이어", "Tracer TLR 700 × 45mm"]],
        geometry: { sizes: divergeSportSizes, rows: [
            { label: "스택 (mm)", values: [578, 592, 610, 634] },
            { label: "리치 (mm)", values: [374, 387, 400, 412] },
            { label: "수평 탑튜브 길이 (mm)", values: [537, 556, 575, 593] },
            { label: "휠베이스 (mm)", values: [1031, 1041, 1060, 1081] },
        ] },
        manual: { label: "한국어 사용 설명서 다운로드", url: "https://media.specialized.com/support/collateral/2026_DIVERGE_E5_USER_MANUAL_KOREAN.pdf" },
        reviews: { label: "공식 상품 페이지", url: divergeSportPath },
    },
}];
