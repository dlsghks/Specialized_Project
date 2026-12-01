import type { Product, ProductPhoto } from "./productTypes";

const assets = import.meta.env.BASE_URL + "images/products/shiv/";
const gallery = (prefix: string, ext: string): ProductPhoto[] =>
    [["side", "측면"], ["front", "앞 사선"], ["rear", "뒤 사선"]].map(([angle, label]) => ({
        label, image: assets + prefix + "-" + angle + "." + ext,
        removeBackground: true,
        preserveForeground: true,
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
            highlights: [["용도", "타임 트라이얼"], ["구성", "프레임셋 모듈"], ["프레임", "FACT 11r Carbon"]],
        },
    };
});
