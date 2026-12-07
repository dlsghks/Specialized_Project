import { bikePhoto, customizeBikes } from "./customize/customizeBikes";
import type { Product, ProductDetailData, ProductSize } from "./productTypes";

export const showcaseProductIds = {
    "tarmac-sl9": "4293533",
    "demo-11": "4293955",
    "crux-5": "4294829",
} as const;

const official = "https://www.specialized.com/kr/ko/";
const media = "https://resources.specialized.com/media-libraries/mleF1gIlpsGs/images/containers/";
const communityImages = `${import.meta.env.BASE_URL}images/community/stories/`;
const photos = {
    indigo: [
        "3DvEonZiHRGzB4FeCtIWrA9nCLk/94527-00_DEMO-11-SW-PDRNDGOTNT-BLKTNT-WHT_HERO-PDP_DARK.webp",
        "3DvEqoTefzes3ZAw73PvwNad2Gg/94527-00_DEMO-11-SW-PDRNDGOTNT-BLKTNT-WHT_FDSQ_DARK.webp",
        "3DvEo41OS17DXhcdpElLpnmRJkl/94527-00_DEMO-11-SW-PDRNDGOTNT-BLKTNT-WHT_RDSQ_DARK.webp",
    ],
    charcoal: [
        "3DvEpmXEz44ln9smdoRhp9VREa8/94527-01_DEMO-11-SW-CHAR-DLMMET-WHT_HERO-PDP_DARK.webp",
        "3DvEpQMlAyPzhUV9nOU28IIDykG/94527-01_DEMO-11-SW-CHAR-DLMMET-WHT_FDSQ_DARK.webp",
        "3DvErJWu3vEYW9iPoVygwtabjf3/94527-01_DEMO-11-SW-CHAR-DLMMET-WHT_RDSQ_DARK.webp",
    ],
    redwood: [
        "3DvFfVEIaRm6bpaLKdhncivbv5T/91427-10_CRUX-5-S-LEVEL-AXS-REDPRL-REDWD-BRCH_HERO-PDP.webp",
        "3DvFfrf7kAk6PHp8amhspECL5mB/91427-10_CRUX-5-S-LEVEL-AXS-REDPRL-REDWD-BRCH_FDSQ.webp",
        "3DvFg30gjiWa3isQTK9DvSVp1xN/91427-10_CRUX-5-S-LEVEL-AXS-REDPRL-REDWD-BRCH_RDSQ.webp",
    ],
    marine: [
        "3DvF0Cpp8EeoOoYPfSidkJqH4Dc/91427-11_CRUX-5-S-LEVEL-AXS-METDPMRNBLU-SHDWSIL-DLMMET_HERO-PDP.webp",
        "3DvExak6SwBtCzifQDbwwDMYMLU/91427-11_CRUX-5-S-LEVEL-AXS-METDPMRNBLU-SHDWSIL-DLMMET_FDSQ.webp",
        "3DvExhBEWwTErqGwBowG5S2FM2w/91427-11_CRUX-5-S-LEVEL-AXS-METDPMRNBLU-SHDWSIL-DLMMET_RDSQ.webp",
    ],
} as const;
const angles = ["측면", "앞 사선", "뒤 사선"];
const sizes = (values: readonly ProductSize[]) => values.map((value) => ({ value }));

const detail: Record<"demo-11" | "crux-5", {
    path: string;
    category: string;
    model: string;
    variants: readonly { key: keyof typeof photos; colorId: string; image: string; sizes?: readonly ProductSize[] }[];
    page: ProductDetailData;
}> = {
    "demo-11": {
        path: "s-works-demo-11/p/4293955",
        category: "산악",
        model: "Demo",
        variants: [
            { key: "indigo", colorId: "5467306", image: "demo-11-side.webp" },
            { key: "charcoal", colorId: "5467327", image: "demo-gloss-charcoal.webp" },
        ],
        page: {
            badge: "S-Works",
            subtitle: "SRAM XX DH · RockShox Boxxer Ultimate",
            story: {
                title: "다운힐 레이스를 위해 개발한 Demo 11",
                description: "월드컵에서 얻은 선수들의 피드백을 바탕으로, 거친 구간에서도 제어력을 유지하도록 개발한 다운힐 레이스 바이크입니다.",
                image: communityImages + "demo-11-creator-story.webp",
            },
            highlights: [
                ["용도", "다운힐 레이싱"],
                ["프레임", "FACT 11m 카본"],
                ["서스펜션", "앞 200mm / 뒤 200mm"],
                ["구동계", "SRAM XX DH"],
            ],
            specifications: [
                ["포크", "RockShox Boxxer Ultimate · 200mm"],
                ["리어 샥", "RockShox Vivid Coil Ultimate DH"],
                ["브레이크", "SRAM Maven Ultimate · 앞 220mm / 뒤 200mm"],
                ["휠", "Roval Traverse Gravity · DT Swiss 350 허브"],
                ["무게", "19.03kg (S4 기준)"],
            ],
            geometry: {
                sizes: ["S3", "S4"],
                rows: [
                    { label: "스택 (하이)", values: ["640mm", "640mm"] },
                    { label: "리치 (중간)", values: ["445mm", "475mm"] },
                    { label: "헤드튜브 각도", values: ["62.5°", "62.5°"] },
                ],
            },
        },
    },
    "crux-5": {
        path: "crux-5-s-level-sram-red-xplr/p/4294829",
        category: "그래블",
        model: "Crux",
        variants: [
            { key: "redwood", colorId: "5469836", image: "crux-5-side.webp" },
            { key: "marine", colorId: "5479044", image: "crux-deep-marine-metallic.webp", sizes: [49, 52, 54, 56] },
        ],
        page: {
            badge: "S-Level",
            subtitle: "SRAM RED XPLR",
            pickupOnly: true,
            story: {
                title: "그래블 레이스를 위해 설계한 Crux 5",
                description: "카본 프레임, 에어로 휠, 통합 콕핏을 조합해 비포장 레이스에서 속도를 유지하도록 설계했습니다.",
                image: communityImages + "crux-5-s-level-gravel-bike-guide.webp",
            },
            highlights: [
                ["용도", "그래블 레이싱"],
                ["프레임", "FACT 10r 카본 · 897g"],
                ["휠", "Roval Terra Aero CL"],
                ["구동계", "SRAM RED XPLR"],
            ],
            specifications: [
                ["림 깊이", "앞 50mm / 뒤 45mm"],
                ["타이어", "Pathfinder 700 × 45 · 튜블리스 레디"],
                ["콕핏", "Roval Terra 통합 콕핏"],
                ["완성차 무게", "7.7kg"],
            ],
            geometry: {
                sizes: [49, 52, 54, 56, 58],
                rows: [
                    { label: "스택", values: ["530mm", "547mm", "560mm", "578mm", "598mm"] },
                    { label: "리치", values: ["375mm", "382mm", "388mm", "400mm", "412mm"] },
                    { label: "휠베이스", values: ["1008mm", "1016mm", "1026mm", "1039mm", "1057mm"] },
                ],
            },
        },
    },
};

export const showcaseProducts: Product[] = customizeBikes.flatMap((bike) => {
    if (bike.categoryId === "tarmac-sl9") return [];
    const { path, category, model, variants, page } = detail[bike.categoryId];
    const id = showcaseProductIds[bike.categoryId];
    const purchaseUrl = official + path;
    return [{
        id, name: bike.name, category, model, price: bike.price, image: bikePhoto(bike.image),
        page: {
            ...page,
            purchaseUrl,
            sizes: sizes(bike.sizes),
            colors: variants.map(({ key, colorId, image, sizes: variantSizes }, index) => ({
                name: bike.colors[index].name,
                swatch: bike.colors[index].finish,
                purchaseUrl: `${purchaseUrl}?color=${colorId}-${id}`,
                sizes: variantSizes && sizes(variantSizes),
                gallery: photos[key].map((path, index) => ({
                    label: angles[index],
                    image: `${media}${path}?fit=max&w=1800&q=85`,
                    thumbnail: `${media}${path}?fit=max&w=240&q=78`,
                    fallbackImage: bikePhoto(image),
                })),
            })),
        },
    }];
});
