import type { Product } from "./productTypes";

// 그리드 그래비티 래디얼 타이어 (스페셜라이즈드 코리아 제품 페이지, 2026-12-04 확인)
// 색상 · 사이즈 옵션은 verifiedProductOptions.ts, 장비 분야는 saleListings.ts의 saleEquipmentDisciplines에 있음
const official = "https://www.specialized.com/kr/ko/";
const media = (path: string) => `https://resources.specialized.com/media-libraries/mleF1gIlpsGs/images/containers/${path}?fit=max&w=2200&h=2200&q=90`;
const square = (key: string) => `https://resources.specialized.com/image/${key}_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp`;

// 두 타이어 공통: 스위트 스팟 플라이 60TPI 그리드 그래비티 케이싱, 튜브리스
const casing = ["케이싱", "비드 투 비드(Bead-to-bead) 보호 기능을 갖춘 스위트 스팟 플라이 60TPI 그리드 그래비티 케이싱"] as const;

export const radialTires: readonly Product[] = [
    {
        id: "1000297914",
        name: "Butcher Grid Gravity Radial T9 TLR",
        category: "타이어",
        price: 85_000,
        // 공식 사이트도 Butcher Grid Trail T9 사진을 대표 이미지로 사용
        image: square("00125-0032_TIRE_BUTCHER-GRID-TRAIL-T9-BLK-29X2.4"),
        page: {
            purchaseUrl: official + "butcher-grid-gravity-radial-t9-tlr/p/1000297914",
            gallery: [
                { label: "대표 이미지", image: media("3DJYIqKTz6GxxId9FKLPZ2DNaJ8/00125-0032_TIRE_BUTCHER-GRID-TRAIL-T9-BLK-29X2.4_HERO-PDP.webp") },
                { label: "정면", image: media("3DJYIhV1rbNM949oeZTg0990uln/00125-0032_TIRE_BUTCHER-GRID-TRAIL-T9-BLK-29X2.4_FRONT.webp") },
            ],
            highlights: [["용도", "트레일, Enduro, 전기 산악자전거(e-MTB)"], ["컴파운드", "GRIPTON 듀얼 T9"]],
            specifications: [
                ["용도", "트레일, Enduro, 전기 산악자전거(e-MTB)"],
                ["지형", "자연 지형 및 테크니컬 지형의 트레일"],
                ["컴파운드", "속도와 컨트롤을 위한 GRIPTON 듀얼 T9 컴파운드"],
                casing,
                ["유형", "튜브리스"],
                ["추산 무게", "27.5x2.4, 1260g · 29x2.4, 1350g"],
            ],
        },
    },
    {
        id: "1000297900",
        name: "Eliminator Grid Gravity Radial T7/T9 TLR",
        category: "타이어",
        price: 85_000,
        image: square("00125-3273_TIRE_ELIMINATOR-GRID-TRAIL-T7-BLK-29X2.4"),
        page: {
            purchaseUrl: official + "eliminator-grid-gravity-radial-t7t9-tlr/p/1000297900",
            gallery: [
                { label: "대표 이미지", image: media("3DJYKuHhwvzNl3MvlmbnhdvooBj/00125-3273_TIRE_ELIMINATOR-GRID-TRAIL-T7-BLK-29X2.4_HERO-PDP.webp") },
                { label: "정면", image: media("3DJYKmaT6l2NdSfBu6jKVtKs11g/00125-3273_TIRE_ELIMINATOR-GRID-TRAIL-T7-BLK-29X2.4_FRONT.webp") },
            ],
            highlights: [["용도", "트레일, Enduro, 전기 산악자전거(e-MTB)"], ["컴파운드", "GRIPTON T7 센터 · T9 숄더"]],
            specifications: [
                ["용도", "트레일, Enduro, 전기 산악자전거(e-MTB)"],
                ["지형", "자연 지형 및 테크니컬 지형의 트레일"],
                ["컴파운드", "낮은 구름 저항의 T7 센터 트레드 · 그립을 위한 T9 숄더 노브"],
                casing,
                ["유형", "튜브리스"],
                ["추산 무게", "27.5x2.4, 1240g · 29x2.4, 1330g"],
            ],
        },
    },
];
