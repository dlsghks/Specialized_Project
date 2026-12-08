import type { PhotoBackgroundSeed, Product, ProductPhoto } from "./productTypes";

const assets = import.meta.env.BASE_URL + "images/products/shiv/";
// Studio matte also shows through the openings between the tubes.
const rubyBackgroundSeeds: Readonly<Record<string, readonly PhotoBackgroundSeed[]>> = {
    side: [[988 / 2000, 496 / 1125], [670 / 2000, 755 / 1125], [796 / 2000, 906 / 1125]],
    front: [[871 / 2000, 455 / 1125], [631 / 2000, 655 / 1125]],
    rear: [[1002 / 2000, 490 / 1125], [611 / 2000, 739 / 1125]],
};
const blackBackgroundSeeds: Readonly<Record<string, readonly PhotoBackgroundSeed[]>> = {
    side: [[340 / 960, 262 / 540], [226 / 960, 408 / 540], [364 / 960, 488 / 540]],
    front: [[902 / 2000, 559 / 1125], [513 / 2000, 820 / 1125], [418 / 2000, 806 / 1125], [1323 / 2000, 958 / 1125]],
    rear: [[828 / 2000, 560 / 1125], [751 / 2000, 863 / 1125], [479 / 2000, 843 / 1125], [1356 / 2000, 840 / 1125]],
};
const gallery = (prefix: string, ext: string): ProductPhoto[] =>
    [["side", "측면"], ["front", "앞 사선"], ["rear", "뒤 사선"]].map(([angle, label]) => ({
        label, image: assets + prefix + "-" + angle + "." + ext,
        removeBackground: true,
        preserveForeground: true,
        backgroundSeeds: (prefix === "shiv-ruby" ? rubyBackgroundSeeds : blackBackgroundSeeds)[angle],
    }));

const models = [
    { id: "shiv-ruby", color: "Gloss Ruby Metallic", swatch: "#a80021", prefix: "shiv-ruby", ext: "png", filter: "빨간색" },
    { id: "shiv-black", color: "Gloss Tarmac Black / Metallic White Silver", swatch: "#151515", prefix: "shiv-black", ext: "webp", filter: "검은색" },
];

export const shivProducts: Product[] = models.map((model) => {
    const photos = gallery(model.prefix, model.ext);
    return {
        id: model.id, name: "S-Works Shiv TT Module", category: "로드", model: "Shiv",
        group: "프레임셋", grade: "S-Works", price: 7_500_000, image: photos[0].image,
        filters: { 컬러: [model.filter], 사이즈: ["XS", "S", "M"], 소재: ["카본"] },
        page: {
            badge: "S-Works", subtitle: "FACT 11r Carbon",
            sizes: ["XS", "S", "M"].map(value => ({ value })),
            pickupOnly: true,
            officialPriceReference: true,
            purchaseUrl: "https://www.specialized.com/kr/ko/에스웍스-쉬브-tt-모듈-s-works-shiv-tt-module/p/" + (model.id === "shiv-ruby" ? "4263273?color=5479332-4263273" : "4221549?color=5441176-4221549"),
            colors: [{ name: model.color, swatch: model.swatch, gallery: photos }],
            specifications: [
                ["프레임", "FACT 11r 카본 · UCI 규정 준수 · 전동 구동계 전용 내부 배선"],
                ["포크", "S-Works FACT 카본 · 12 × 100 mm 스루액슬"],
                ["뒤 스루액슬", "12 × 142 mm"],
                ["브레이크 마운트", "플랫 마운트 디스크"],
                ["바텀 브래킷", "BSA 나사산 방식"],
                ["콕핏", "Shiv TT 일체형 에어로바 및 스템"],
                ["시트포스트", "Venge 에어로 FACT 카본 · Di2 호환"],
                ["시트 클램프", "Shiv TT 내장형 웨지"],
                ["프레임 무게", "2.69 kg (M 사이즈, 제조사 표기)"],
            ],
            highlights: [["용도", "타임 트라이얼"], ["구성", "프레임셋 모듈"], ["프레임", "FACT 11r Carbon"]],
        },
    };
});
