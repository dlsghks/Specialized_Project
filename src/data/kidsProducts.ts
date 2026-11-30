import { studioBikePhoto } from "./studioBikePhotos";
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
        pickupOnly: true,
        purchaseUrl,
        sizes: [{ value: 20 }],
        colors: colors.map(({ key, name, swatch, code }) => ({
            name, swatch, purchaseUrl: `${purchaseUrl}?color=${code}-186957`,
            gallery: angles.map(([angle, label]) =>
                studioBikePhoto(`jett-20-${key}-${angle}`, `${assets}jett-20-${key}-${angle}.webp`, label)),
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

const hotwalkUrl = "https://www.specialized.com/kr/ko/핫워크-hotwalk/p/4222028";
const hotwalkColors = [
    { key: "sunshine", name: "Gloss California Sunshine", swatch: "#f7b400", code: 5383255 },
    { key: "oasis", name: "Gloss Oasis", swatch: "#aee2bf", code: 5383256 },
    { key: "sky-blue", name: "Gloss Sky Blue", swatch: "#338de5", code: 5383257 },
    { key: "purple", name: "Gloss Purple Haze", swatch: "#493189", code: 5383277 },
];

export const hotwalk: Product = {
    id: "hotwalk", name: "Hotwalk", category: "아동용", model: "Hotwalk", price: 250_000,
    image: assets + "hotwalk-purple.webp",
    filters: { 사이즈: ["12"], 컬러: ["노란색", "녹색", "파란색", "보라"], 소재: ["알루미늄"] },
    page: {
        subtitle: "12인치 어린이 밸런스 바이크",
        purchaseUrl: hotwalkUrl,
        defaultColor: "Gloss Purple Haze",
        sizes: [{ value: 12 }],
        colors: hotwalkColors.map(({ key, name, swatch, code }) => ({
            name,
            swatch,
            purchaseUrl: `${hotwalkUrl}?color=${code}-4222028`,
            gallery: [studioBikePhoto(`hotwalk-${key}`, `${assets}hotwalk-${key}.webp`, "측면")],
        })),
        highlights: [["용도", "밸런스 바이크"], ["권장 연령", "18개월~4세"], ["휠", "12인치"], ["프레임", "A1 프리미엄 알루미늄"]],
        specifications: [
            ["타이어", "Rhythm Lite Airless · 12 × 2.3인치"],
            ["핸들바", "스틸 · 폭 400mm"],
            ["조립", "조립 필요 · 공구 포함"],
        ],
    },
};

export const jett24: Product = {
    id: "jett-24", name: "Jett 24", category: "아동용", model: "Jett", price: 590_000,
    image: assets + "jett-24-side.webp",
    filters: { 사이즈: ["24"], 소재: ["알루미늄"] },
    page: {
        subtitle: "24인치 어린이 자전거",
        officialPriceReference: true,
        purchaseUrl: "https://www.specialized.com/kr/ko/제트-24-jett-24/p/216940?color=349739-216940",
        highlights: [["용도", "어린이 라이딩"], ["휠", "24인치"]],
        gallery: [{ label: "측면", image: assets + "jett-24-side.webp" }],
    },
};
