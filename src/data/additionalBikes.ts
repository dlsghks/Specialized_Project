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

export const additionalBikes: Product[] = models.map((bike, index) => {
    const gallery = photos[index].map((path, angle) => ({
        label: angles[angle],
        image: `${cdn}${path}?fit=max&w=1600&q=85`,
        thumbnail: `${cdn}${path}?fit=max&w=240&q=78`,
    }));
    return {
        id: bike.id, name: bike.name, category: bike.category, model: bike.model,
        group: "group" in bike ? bike.group : "자전거", price: bike.price,
        image: gallery[0].thumbnail,
        filters: { 사이즈: bike.sizes },
        page: {
            lightGallery: true,
            pickupOnly: true,
            sizes: bike.sizes.map((value) => ({ value })),
            colors: [{ name: bike.color, swatch: bike.swatch, gallery }],
            purchaseUrl: official + bike.path,
            highlights: bike.specs.slice(0, 2),
            specifications: bike.specs,
        },
    };
});
