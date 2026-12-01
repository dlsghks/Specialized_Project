import type { Product, ProductPhoto } from "./productTypes";

const assets = import.meta.env.BASE_URL + "images/products/shiv/";
const gallery = (prefix: string, ext: string): ProductPhoto[] =>
    [["HERO-PDP", "측면"], ["FDSQ", "앞 사선"], ["RDSQ", "뒤 사선"]].map(([angle, label]) => ({
        label, image: assets + prefix + "_" + angle + "." + ext,
        removeBackground: true,
    }));

const models = [
    { id: "shiv-ruby", color: "Ruby Metallic / Metallic White Silver", swatch: "#a80021", prefix: "77427-00_SHIV-TT-SW-MODULE-RBYMET-METWHTSIL", ext: "png", filter: "빨간색" },
    { id: "shiv-black", color: "Tarmac Black / White", swatch: "#151515", prefix: "77427-01_SHIV-TT-SW-MODULE-TARBLK-WHT", ext: "webp", filter: "검은색" },
];

export const shivProducts: Product[] = models.map((model) => {
    const photos = gallery(model.prefix, model.ext);
    return {
        id: model.id, name: "S-Works Shiv TT Module", category: "로드", model: "Shiv",
        group: "프레임셋", grade: "S-Works", price: null, image: photos[0].image,
        filters: { 컬러: [model.filter] },
        page: {
            badge: "S-Works", subtitle: "타임 트라이얼 프레임셋",
            colors: [{ name: model.color, swatch: model.swatch, gallery: photos }],
            highlights: [["용도", "타임 트라이얼"], ["구성", "프레임셋 모듈"]],
        },
    };
});
