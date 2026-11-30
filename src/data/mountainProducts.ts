import type { Product } from "./productTypes";

const assets = `${import.meta.env.BASE_URL}images/products/mountain/`;
const purchaseUrl = "https://www.specialized.com/kr/ko/stumpjumper-15-evo-alloy-sram-nx-eagle-rockshoxx-fusion/p/4291350";
const sizes = ["S2", "S3", "S4"];
const colors = [
    { key: "obsidian", name: "Satin Metallic Obsidian", swatch: "#404242", code: "5466628", rearPhoto: true },
    { key: "gold", name: "Satin Burnt Gold Metallic", swatch: "#a47950", code: "5466629", rearPhoto: false },
];
const angles = [["side", "측면"], ["front", "앞 사선"], ["rear", "뒤 사선"]];

export const stumpjumper: Product = {
    id: "stumpjumper", name: "Stumpjumper 15 EVO Alloy", category: "산악", model: "Stumpjumper",
    price: 3_900_000, image: assets + "stumpjumper-obsidian-side.webp",
    filters: { 사이즈: sizes, 컬러: ["검은색", "갈색"], 소재: ["알루미늄"], 브랜드: ["스램"], 구성: ["1x", "11 · 12 · 13-Speed"] },
    page: {
        subtitle: "SRAM NX Eagle · RockShox / X-Fusion",
        lightGallery: true,
        pickupOnly: true,
        purchaseUrl,
        sizes: sizes.map((value) => ({ value })),
        colors: colors.map(({ key, name, swatch, code, rearPhoto }) => ({
            name, swatch,
            purchaseUrl: `${purchaseUrl}?color=${code}-4291350`,
            gallery: angles.slice(0, rearPhoto ? 3 : 2).map(([angle, label]) => ({
                label,
                image: `${assets}stumpjumper-${key}-${angle}.webp`,
                blendBackground: true,
            })),
        })),
        highlights: [
            ["용도", "트레일 · 올마운틴"],
            ["프레임", "M5 알루미늄"],
            ["구동계", "SRAM NX Eagle"],
            ["포크", "RockShox Psylo Silver · 160mm"],
        ],
        specifications: [
            ["리어 샥", "X-Fusion O2 Pro RL · 210 × 55mm"],
            ["브레이크", "SRAM DB6 · 4피스톤 유압 디스크"],
            ["휠 규격", "S2 앞 29 / 뒤 27.5인치 · S3–S4 앞뒤 29인치"],
            ["타이어", "앞 Butcher GRID TRAIL T9 · 뒤 Eliminator GRID TRAIL T7"],
        ],
    },
};
