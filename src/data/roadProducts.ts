import type { Product } from "./productTypes";

const assets = `${import.meta.env.BASE_URL}images/products/road/`;
const official = "https://www.specialized.com/kr/ko/";
const roubaix = official + "루베-sl8-콤프-roubaix-sl8-comp/p/218669";
const allez = official + "알레-스포츠-allez-sport/p/221615";
const angles = [
    ["side", "측면"],
    ["front", "앞 사선"],
    ["rear", "뒤 사선"],
    ["cockpit", "콕핏"],
    ["head-tube", "헤드튜브"],
] as const;
const gallery = (key: string, count: number) => angles.slice(0, count).map(([angle, label]) => ({
    label,
    image: `${assets}${key}-${angle}.webp`,
    blendBackground: true,
}));

export const roadProducts: Product[] = [
    {
        id: "roubaix-sl8-comp", name: "Roubaix SL8 Comp", category: "로드", model: "Roubaix", grade: "Comp",
        price: 3_850_000, listPrice: 5_500_000, image: assets + "roubaix-lake-side.webp",
        filters: { 사이즈: ["44", "49", "52"], 컬러: ["파란색", "하얀색"], 소재: ["카본"], 브랜드: ["시마노"] },
        page: {
            subtitle: "Shimano 105 Di2",
            lightGallery: true,
            pickupOnly: true,
            purchaseUrl: roubaix,
            sizes: [44, 49, 52].map((value) => ({ value })),
            geometry: {
                sizes: [44, 49, 52],
                rows: [
                    { label: "스택 (mm)", values: [543, 549, 566] },
                    { label: "리치 (mm)", values: [353, 363, 370] },
                    { label: "휠베이스 (mm)", values: [994, 992, 998] },
                ],
            },
            colors: [
                {
                    name: "Satin Metallic Deep Lake / White Sage Metallic",
                    swatch: "linear-gradient(#50636b 50%, #b6c1ba 50%)",
                    purchaseUrl: roubaix + "?color=355680-218669",
                    gallery: gallery("roubaix-lake", 5),
                },
                {
                    name: "Gloss Red Ghost Pearl over Dune White / Metallic Obsidian",
                    swatch: "linear-gradient(#e3e1dc 50%, #312c28 50%)",
                    purchaseUrl: roubaix + "?color=355681-218669",
                    gallery: gallery("roubaix-dune", 5),
                },
            ],
            highlights: [["용도", "엔듀런스 로드"], ["프레임", "FACT 10r 카본"], ["구동계", "Shimano 105 Di2 · 12단"], ["포크", "Future Shock 3.2"]],
            specifications: [["브레이크", "Shimano 105 유압 디스크 · 앞뒤 160mm"], ["휠", "DT Swiss G540"], ["타이어", "S-Works Mondo 2BR · 700 × 32c"], ["완성차 무게", "8.97kg (56 사이즈 기준)"]],
        },
    },
    {
        id: "allez-sport", name: "Allez Sport", category: "로드", model: "Allez", grade: "Sport",
        price: 1_700_000, image: assets + "allez-dove-side.webp",
        filters: { 사이즈: ["44", "49", "52", "54", "56", "58"], 컬러: ["회색", "검은색", "파란색"], 소재: ["알루미늄"], 브랜드: ["시마노"], 구성: ["2x"] },
        page: {
            subtitle: "Shimano Tiagra",
            lightGallery: true,
            purchaseUrl: allez,
            sizes: [44, 49, 52, 54, 56, 58].map((value) => ({ value })),
            geometry: {
                sizes: [44, 49, 52, 54, 56, 58],
                rows: [
                    { label: "스택 (mm)", values: [519, 536, 552, 569, 590, 610] },
                    { label: "리치 (mm)", values: [356, 359, 364, 370, 378, 386] },
                    { label: "휠베이스 (mm)", values: [984, 984, 995, 998, 1008, 1017] },
                ],
            },
            colors: [
                {
                    name: "Gloss Dove Grey / Cool Grey / Chameleon Lapis",
                    swatch: "linear-gradient(#cccad1 50%, #5c5d65 50%)",
                    purchaseUrl: allez + "?color=366241-221615",
                    gallery: gallery("allez-dove", 3),
                },
                {
                    name: "Satin Tropical Teal / Teal Tint / Arctic Blue",
                    swatch: "linear-gradient(#365760 50%, #273542 50%)",
                    purchaseUrl: allez + "?color=363442-221615",
                    gallery: gallery("allez-teal", 3),
                },
                {
                    name: "Gloss Tarmac Black",
                    swatch: "linear-gradient(#080808 50%, #bc806f 50%)",
                    purchaseUrl: allez + "?color=366205-221615",
                    gallery: gallery("allez-black", 3),
                },
            ],
            highlights: [["용도", "로드 라이딩"], ["프레임", "E5 프리미엄 알루미늄"], ["포크", "FACT 풀 카본"], ["구동계", "Shimano Tiagra · 10단"]],
            specifications: [["브레이크", "Shimano Tiagra 유압 디스크 · 앞뒤 160mm"], ["휠", "Axis Sport Disc"], ["타이어", "Specialized Roadsport · 700 × 30c"], ["완성차 무게", "9.04kg (56 사이즈 기준)"]],
        },
    },
];
