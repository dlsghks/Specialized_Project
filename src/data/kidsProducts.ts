import type { Product } from "./productTypes";

const assets = `${import.meta.env.BASE_URL}images/products/kids/`;
const purchaseUrl = "https://www.specialized.com/kr/ko/제트-20-jett-20/p/186957";
const colors = [
    { key: "cobalt", name: "Gloss Cobalt / Ice Blue", swatch: "#1646b8", code: "298940" },
    { key: "black", name: "Gloss Cast Black / Smoke", swatch: "#232426", code: "298925" },
    { key: "oasis", name: "Gloss Oasis / Forest Green", swatch: "#a5d7c8", code: "302620" },
    { key: "raspberry", name: "Gloss Raspberry / UV Lilac", swatch: "#7d2144", code: "298948" },
];
const angles = [["side", "측면"], ["front", "앞 사선"], ["rear", "뒤 사선"]];

export const jett20: Product = {
    id: "jett-20", name: "Jett 20", category: "아동용", model: "Jett", price: 540_000,
    image: assets + "jett-20-cobalt-side.webp",
    filters: { 사이즈: ["20"], 컬러: ["파란색", "검은색", "녹색", "빨간색"], 소재: ["알루미늄"] },
    page: {
        subtitle: "20인치 어린이 자전거",
        lightGallery: true,
        pickupOnly: true,
        purchaseUrl,
        sizes: [{ value: 20 }],
        colors: colors.map(({ key, name, swatch, code }) => ({
            name, swatch, purchaseUrl: `${purchaseUrl}?color=${code}-186957`,
            gallery: angles.map(([angle, label]) => ({
                label,
                image: `${assets}jett-20-${key}-${angle}.webp`,
                blendBackground: true,
            })),
        })),
        highlights: [["용도", "어린이 라이딩"], ["휠", "20인치"], ["프레임", "A1 프리미엄 알루미늄"], ["구동계", "7단"]],
        specifications: [
            ["변속 레버", "microSHIFT TS39"],
            ["브레이크", "레버 간격을 조절할 수 있는 V 브레이크"],
            ["타이어", "Pathfinder Sport · 20 × 2.0인치"],
            ["크랭크 길이", "105mm / 125mm 조절"],
        ],
    },
};
