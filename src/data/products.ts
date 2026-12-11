import { officialSaleListings } from "./saleListings";
import { studioBikePhoto } from "./studioBikePhotos";
import { hotwalk, jett20, jett24 } from "./kidsProducts";
import { additionalBikes } from "./additionalBikes";
import { stumpjumper } from "./mountainProducts";
import { roadProducts } from "./roadProducts";
import { shivProducts } from "./shivProducts";
import { showcaseProducts } from "./showcaseProducts";
import { equipmentDetails } from "./equipmentDetails";
import { radialTires } from "./radialTires";
import { customizeParts, partImage, partSteps } from "./customize/customizeParts";
import { bannerImage, frames, gradeLabels, grades, tarmacProduct } from "./catalog/productTarmac";
import type { Product, ProductDetailData } from "./productTypes";

const gearAssets = `${import.meta.env.BASE_URL}images/customize/gear/`;
const [sWorksFrame] = frames;
const [, sLevel, comp] = grades;
function tarmacComparisonDetail(model: typeof sLevel, badge: string, subtitle: string): ProductDetailData {
    const specifications = model.specs.map((value, index) => [gradeLabels[index], value] as const);
    return {
        presentation: "premium",
        badge, subtitle,
        purchaseUrl: model.url,
        story: {
            title: "타막 SL9 로드 레이스 라인업",
            description: `타막 SL9의 ${badge} 등급입니다. 완성차 등급 비교에서 프레임, 구동계와 휠 구성을 살펴보세요.`,
            image: bannerImage,
        },
        grades: tarmacProduct.page?.grades,
        frames: tarmacProduct.page?.frames,
        highlights: specifications,
        specifications,
    };
}
const sl9Filters = { 사이즈: ["49", "52", "54", "56", "58"], 소재: ["카본"], 브랜드: ["스램"], 구성: ["2x", "11 · 12 · 13-Speed"] };

const bikeCategories = new Set(["로드", "산악", "그래블", "액티브", "아동용"]);

export const bikes: readonly Product[] = [
    tarmacProduct,
    ...showcaseProducts,
    {
        id: "4293534", name: sLevel.name, category: "로드", price: sLevel.price, image: sLevel.image,
        filters: { ...sl9Filters, 컬러: ["회색"] },
        page: {
            ...tarmacComparisonDetail(sLevel, "S-Level", "SRAM RED AXS"),
            gallery: [{ label: "측면", image: sLevel.image, framing: { scale: .9 } }],
        },
    },
    {
        id: "4293529", name: comp.name, category: "로드", price: comp.price, image: comp.image,
        filters: { ...sl9Filters, 컬러: ["빨간색"] },
        page: {
            ...tarmacComparisonDetail(comp, "Comp", "SRAM Rival AXS"),
            gallery: [{ label: "측면", image: comp.image, framing: { scale: .9 } }],
        },
    },
    ...roadProducts,
    ...shivProducts,
    stumpjumper,
    jett20,
    jett24,
    hotwalk,
    ...additionalBikes,
    ...officialSaleListings.filter(({ category }) => bikeCategories.has(category)),
];

const equipmentParts = new Map<string, Product>();
for (const catalog of Object.values(customizeParts)) {
    for (const { key, category } of partSteps) {
        for (const { id, name, productUrl } of catalog[key]) {
            const detail = equipmentDetails[id];
            const image = partImage(id);
            const gallery = detail?.photos?.map((photo, index) => ({
                label: index === 0 ? "대표 이미지" : "추가 이미지",
                image: photo,
                thumbnail: photo.replace("w=2200&h=2200", "w=240&h=240").replace("q=90", "q=78"),
                fallbackImage: image,
            })) ?? [{ label: "제품 사진", image, removeBackground: true }];
            equipmentParts.set(id, {
                id, name, category, price: detail?.price ?? null, image,
                page: {
                    gallery,
                    purchaseUrl: productUrl,
                    priceFrom: detail?.priceFrom,
                    highlights: detail?.specifications.slice(0, 2),
                    specifications: detail?.specifications,
                },
            });
        }
    }
}

export const equipment: readonly Product[] = [
    ...equipmentParts.values(),
    // 래디얼 타이어는 정가 상세 데이터로 대체 (할인 목록의 같은 상품은 빼서 중복 방지)
    ...radialTires,
    ...officialSaleListings.filter(({ id, category }) => !bikeCategories.has(category) && !radialTires.some((tire) => tire.id === id)),
    {
        id: "4293537", name: sWorksFrame.name, category: "프레임셋", price: sWorksFrame.price, detail: sWorksFrame.detail,
        image: sWorksFrame.image, filters: { 사이즈: ["49", "52", "54", "56"], 컬러: ["검은색"], 소재: ["카본"] },
        page: {
            badge: "S-Works", purchaseUrl: sWorksFrame.url,
            gallery: [studioBikePhoto("tarmac-frameset", sWorksFrame.image, "측면")],
            highlights: [["프레임", sWorksFrame.detail]],
        },
    },
    // The remaining comparison frames have their own internal detail routes.
    ...frames.slice(1).map((frame): Product => ({
        id: frame.productId, name: frame.name, category: "프레임셋", model: "Tarmac",
        group: "프레임셋", grade: frame.name.startsWith("S-Works") ? "S-Works" : undefined,
        price: frame.price, detail: frame.detail, image: frame.image,
        filters: { 소재: ["카본"] },
        page: {
            badge: frame.name.startsWith("S-Works") ? "S-Works" : "프레임셋",
            subtitle: frame.detail, purchaseUrl: frame.url, pickupOnly: true,
            gallery: [{ label: "측면", image: frame.image, originalStudio: true }],
            highlights: [[frame.name.includes("레플리카") ? "팀 에디션" : "프레임", frame.detail]],
            frames: tarmacProduct.page?.frames,
        },
    })),
    { id: "evade-4", name: "S-Works Evade 4 LTD", category: "헬멧", price: 450000, image: gearAssets + "S-Works_Evade4.webp" },
    { id: "s-works-carbon-rib-cage-3", name: "S-Works Carbon Rib Cage 3", category: "물통 케이지", price: 99000, image: gearAssets + "S-Works_Carbon_Rib_Cage3.webp" },
    { id: "ares-2", name: "S-Works Ares 2 LTD", category: "슈즈", price: 590000, image: gearAssets + "S-Works_Ares2.webp" },
];

export const products = [...bikes, ...equipment];
export const saleProducts = products.filter(({ price, listPrice }) =>
    price !== null && listPrice !== undefined && listPrice > price);
export const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
export const formatProductPrice = (price: Product["price"], from = false) =>
    price === null ? "공식몰에서 가격 확인" : `${from ? "시작가 " : ""}${won.format(price)}`;
