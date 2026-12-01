import type { ProductDetailData } from "./productTypes";

type EquipmentDetail = {
    price: number;
    priceFrom?: boolean;
    specifications: NonNullable<ProductDetailData["specifications"]>;
    photos?: readonly string[];
};

const media = (path: string) => `https://resources.specialized.com/media-libraries/mleF1gIlpsGs/images/containers/${path}?fit=max&w=2200&h=2200&q=90`;
const image = (key: string) => `https://resources.specialized.com/image/${key}?fit=max&w=2200&h=2200&fm=webp&q=90`;

// Prices and configurations from the corresponding Specialized Korea product pages.
export const equipmentDetails: Partial<Record<string, EquipmentDetail>> = {
    "romin-evo-mimic": {
        price: 98_000,
        specifications: [
            ["지지 기술", "Body Geometry · MIMIC"],
            ["레일", "할로우 크로몰리"],
            ["너비", "143 / 155 / 168mm"],
        ],
        photos: [
            media("3DJwmxQBB0gh6EeZj3ZfxHyTc9s/27120-630_SDDL_ROMIN-EVO-W-MIMIC-COMP-SADDLE-WMN-BLK-155_HERO.webp"),
            media("3DJwmsI29qoliWjREHf1XBUDwle/27120-630_SDDL_ROMIN-EVO-W-MIMIC-COMP-SADDLE-WMN-BLK-155_SIDE.webp"),
        ],
    },
    "cannibal": {
        price: 59_500,
        specifications: [
            ["용도", "다운힐 · 엔듀로"],
            ["케이싱", "Grid Gravity 2겹"],
            ["컴파운드", "GRIPTON T9"],
        ],
        photos: [
            media("3DJYA4AsgU9slSRUInpo8dzKCdq/00122-340_TIRE_CANNIBAL-GRID-GRAVITY-2BR-T9-TIRE-29X24_HERO.webp"),
            media("3DJYA1MB4dGqizQFa02UBFmjkjS/00122-340_TIRE_CANNIBAL-GRID-GRAVITY-2BR-T9-TIRE-29X24_FRONT.webp"),
        ],
    },
    "fast-trak": {
        price: 49_000,
        specifications: [
            ["용도", "크로스컨트리"],
            ["케이싱", "Control 60 TPI"],
            ["컴파운드", "GRIPTON T5"],
        ],
        photos: [
            media("3DJYAu1H22M5p01r6g61jKnnco5/00122-400_TIRE_FAST-TRAK-CONTROL-2BR-T5-TIRE-29X235_HERO.webp"),
            media("3DJYAsd50aps55tfqe2CpSCFf0E/00122-400_TIRE_FAST-TRAK-CONTROL-2BR-T5-TIRE-29X235_FRONT.webp"),
        ],
    },
    "butcher": {
        price: 42_500,
        priceFrom: true,
        specifications: [
            ["용도", "트레일 · 그래비티"],
            ["케이싱", "60 TPI 2겹"],
            ["컴파운드", "GRIPTON T9"],
        ],
        photos: [
            image("00120-001_TIRE_BUTCHER-GRID-TRAIL-2BR-TIRE-29X26_HERO"),
            image("00120-001_TIRE_BUTCHER-GRID-TRAIL-2BR-TIRE-29X26_FRONT"),
        ],
    },
    "control-sl-v-370": {
        price: 525_000,
        priceFrom: true,
        specifications: [
            ["용도", "XC · 다운컨트리"],
            ["림 깊이 / 내폭", "25 / 29mm"],
            ["휠셋 무게", "1,590g (테이프·밸브 포함)"],
        ],
        photos: [
            media("3DJy8M9MeiVOa2WMohUZ8prdlW8/30126-290_CONTROL-SL-V-370-29-FRONT-28H-SATIN-CARBON-BLK_HERO-PDP.webp"),
            media("3DJy8HcnoNXJsDnwgRtPYE6VMZT/30126-290_CONTROL-SL-V-370-29-FRONT-28H-SATIN-CARBON-BLK_DEPTH-PDP.webp"),
        ],
    },
    "traverse-alloy-350": {
        price: 300_000,
        specifications: [
            ["림 소재", "6013 알루미늄 합금"],
            ["림 구조", "오프셋 설계"],
            ["브레이크 마운트", "6볼트"],
        ],
        photos: [
            media("3DJy4XuCtJbhtcHFmJuCfjvylyn/30123-940_WHL_TRAVERSE-ALLOY-350-29-6B-REAR-BLK-CHAR-HERO.webp"),
            media("3DJy4QFx8lZTKMrf2d9AOeFBtqK/30123-940_WHL_TRAVERSE-ALLOY-350-29-6B-FRONT-BLK-CHAR_DEPTH.webp"),
        ],
    },
    "control-ii-cockpit": {
        price: 440_000,
        specifications: [
            ["소재", "고탄성 카본"],
            ["너비 / 라이즈", "760 / 5mm"],
            ["무게", "240g (70mm 기준)"],
        ],
        photos: [
            media("3DvEfbbuxEctHVBadxBuU19WCRt/21126-111_WHL_ROVAL-CONTROL-II-COCKPIT-SATIN-CARBON-GLOSS-BLKCP-760MM-X_HERO-PDP_DARK.webp"),
            media("3DvEg4QiMK5zK1GczTV4OxTlQSj/21126-111_WHL_ROVAL-CONTROL-II-COCKPIT-SATIN-CARBON-GLOSS-BLKCP-760MM-X_FRONT_DARK.webp"),
        ],
    },
    "control-cockpit": {
        price: 392_000,
        specifications: [
            ["구조", "XC용 카본 일체형 콕핏"],
            ["핸들바 너비", "780mm"],
            ["스템 길이", "60 / 70 / 80 / 90mm"],
        ],
        photos: [
            media("3DJuQOZqBs4AUC8i7OGLV0WUcmN/21123-112_CMPNT_ROVAL-CONTROL-COCKPIT-780mm-x-80mm_HERO.1.webp"),
            media("3Dv8LQm2w6l67M75v2sNFrwtLL3/21123-112_CMPNT_ROVAL-CONTROL-COCKPIT-780mm-x-80mm_FRONT%20(1).webp"),
        ],
    },
    "control-sl-35": {
        price: 140_000,
        specifications: [
            ["소재", "고탄성 카본"],
            ["너비", "780mm"],
            ["라이즈", "0 / 20mm"],
        ],
        photos: [
            media("3DJuQYMTuQg0sxVKQro7s8r9v0W/21123-122_CMPNT_ROVAL-CONTROL-SL-BAR-CARB-BLK-35-X-780MM_HERO.webp"),
            media("3DJuQOERkwrGH03GMIyz1De4hDL/21123-122_CMPNT_ROVAL-CONTROL-SL-BAR-CARB-BLK-35-X-780MM-20MM_HERO.webp"),
        ],
    },
    "power-evo-mirror": {
        price: 520_000,
        specifications: [
            ["지지 기술", "Mirror"],
            ["쉘 및 레일", "카본"],
            ["무게", "212g (130mm 기준)"],
        ],
        photos: [
            media("3DJwq8uOXusNhtxNskLAedkkmJz/27124-850_SDDL_SW-POWER-EVO-MIRROR-SADDLE-BLK_HERO-PDP_DARK.webp"),
            media("3DJwqJizoLz36DYtnWuuyCpFNZK/27124-850_SDDL_SW-POWER-EVO-MIRROR-SADDLE-BLK_SIDE_DARK.webp"),
        ],
    },
    "power-arc-expert": {
        price: 180_000,
        specifications: [
            ["레일", "할로우 티타늄"],
            ["패딩", "레벨 2 PU 폼"],
            ["너비", "143 / 155 / 168mm"],
        ],
        photos: [
            image("27118-153_SDDL_POWER-ARC-EXPERT_BLK_HERO"),
            image("27118-153_SDDL_POWER-ARC-EXPERT_BLK_BOTTOM"),
        ],
    },
    "s-works-power": {
        price: 360_000,
        specifications: [
            ["쉘 및 레일", "FACT 카본"],
            ["패딩", "레벨 1 PU 폼"],
            ["너비", "130 / 143 / 155mm"],
        ],
        photos: [
            image("27116-170_SDDL_SW-POWER-CARBON_BLK"),
            media("3DJwcAU2BOvxyOFmg5nvKo4pZOS/27116-170_SDDL_SW-POWER_BLK_BOTTOM_1.webp"),
        ],
    },
    "cotton-tlr": {
        price: 84_000,
        specifications: [
            ["케이싱", "320 TPI 코튼 튜블리스 레디"],
            ["컴파운드", "GRIPTON T2/T5"],
            ["규격", "700 × 28 / 30 / 32c"],
        ],
        photos: [
            media("3DJXU7LJO9UUceN0AciTzbYvZIv/00026-180_TIRE_COTTON-TLR-700X28C_HERO-PDP.webp"),
            media("3DvBJcJakUYbc9sjxbdmUxlxDKx/00026-180_TIRE_COTTON-TLR-700X28C_FRONT.webp"),
        ],
    },
    "rapidair-tlr": {
        price: 66_000,
        priceFrom: true,
        specifications: [
            ["용도", "로드 레이싱"],
            ["케이싱", "120 TPI 튜블리스"],
            ["무게", "220g(26c) / 230g(28c)"],
        ],
        photos: [
            media("3DJXTCt0RJShbEOp2SaiDQ1ED5E/00025-920_TIRE_RAPIDAIR-TLR-700X28C_HERO-PDP.webp"),
            media("3DvBJdoap9qbnR8bCJyrTd7XoHp/00025-920_TIRE_RAPIDAIR-TLR-700X28C_FRONT.webp"),
        ],
    },
    "mondo": {
        price: 60_000,
        specifications: [
            ["케이싱", "120 TPI"],
            ["컴파운드", "GRIPTON T2/T5"],
            ["펑크 보호", "GRID RACE · BlackBelt"],
        ],
        photos: [
            media("3DJXHBlZT8az3YgcbtwtFGLOQiT/00022-460_TIRE_SW-MONDO-2BR-TIRE-700X32C_HERO.webp"),
            media("3DJXGXpXheUWzrJVF7pN8NwZToG/00022-460_TIRE_SW-MONDO-2BR-TIRE-700X32C_FRONT.webp"),
        ],
    },
    "rapide-clx-iii": {
        price: 2_100_000,
        priceFrom: true,
        specifications: [
            ["규격", "700c · 앞/뒤 개별 옵션"],
            ["림 깊이", "앞 51mm / 뒤 48mm"],
            ["스포크", "카본 · 앞 18개 / 뒤 24개"],
            ["권장 타이어", "28mm 최적화"],
        ],
        photos: [
            media("3DJxnYjRP3C3Kf4bm6xc6Z9Wu8S/30026-650_WHL_RAPIDE-CLX-III-700C-FRONT-GLOSS-CARBON-GLOSS_HERO-PDP_DARK.webp"),
            media("3DJxnT6vJJCCjvrX0sCD1EWh3GH/30026-650_WHL_RAPIDE-CLX-III-700C-FRONT-GLOSS-CARBON-GLOSS_DEPTH_DARK.webp"),
        ],
    },
    "roval-321-disc": {
        price: 3_200_000,
        specifications: [
            ["구성", "로드 타임트라이얼용 디스크 휠"],
            ["브레이크", "디스크 브레이크"],
            ["색상", "Carbon / Gloss White"],
        ],
        photos: [
            media("3DJxdzrcSOaZBopH6roGYmhMYz6/30021-893_WHL_321-DISC-BRAKE-REAR-CARBON-GLOSS-WHT_HERO.webp"),
            media("3DJxdyxWCcCKkil13TnXYXwcVO7/30021-893_WHL_321-DISC-BRAKE-REAR-CARBON-GLOSS-WHT_DEPTH.webp"),
        ],
    },
    "rapide-clx-ii": {
        price: 1_500_000,
        priceFrom: true,
        specifications: [
            ["규격", "700c 카본 클린처 · 튜블리스 호환"],
            ["림 깊이", "앞 51mm / 뒤 60mm"],
            ["림 내폭", "앞뒤 21mm"],
            ["휠셋 무게", "1,520g (테이프·밸브 포함)"],
        ],
        photos: [
            media("3DJxgW8tdhJQSiiGFFEjheoN0RS/30022-591_WHL_RAPIDE-CLX-TUBELESS-SATIN-CARBON-WHT-700C_HERO.webp"),
            media("3DJxgAoapEJgruMvaBq3RoKB0Gb/30022-591_WHL_RAPIDE-CLX-TUBELESS-SATIN-CARBON-WHT-700C_FRONT.webp"),
        ],
    },
    "rapide-cockpit": {
        price: 510_000,
        priceFrom: true,
        specifications: [
            ["구성", "로드용 일체형 핸들바·스템"],
            ["옵션", "스템 길이·핸들바 폭 조합"],
            ["플레어 옵션", "일부 규격 4° 또는 10°"],
        ],
        photos: [
            media("3HEbAyvYMTATEMvLojmJCWc1T0F/21023-061_WHL_ROVAL-RAPIDE-RD-COCKPIT-CARB-BLK_HERO-PDP_DARK.webp"),
            media("3HEbBUaIrQNc0zSCbfGTObu7JrD/21023-061_WHL_ROVAL-RAPIDE-RD-COCKPIT-CARB-BLK_FRONT_DARK.webp"),
        ],
    },
    "alpinist-handlebar": {
        price: 232_000,
        specifications: [
            ["리치 / 드롭", "75 / 125mm"],
            ["플레어", "4°"],
            ["무게", "167g (400mm 기준)"],
        ],
        photos: [
            image("21026-070_ROVAL-ALPINIST-RD-BAR-SATIN-CARBON-GLOSS-BLK-400MM_HERO-PDP"),
            image("21026-070_ROVAL-ALPINIST-RD-BAR-SATIN-CARBON-GLOSS-BLK-400MM_TOP-PDP"),
        ],
    },
    "shallow-bend": {
        price: 145_000,
        specifications: [
            ["소재", "FACT 카본"],
            ["형상", "셸로우 벤드 드롭"],
            ["케이블", "듀얼 케이블 라우팅"],
        ],
        photos: [
            media("3DJu73IQkfqKA7us7iVqboWcRxf/21015-1005_CMPNT_SW-CARBON-SHALLOW-RD-BAR.webp"),
        ],
    },
    "romin-evo-mirror": {
        price: 420_000,
        specifications: [
            ["지지 기술", "Mirror"],
            ["쉘 및 레일", "FACT 카본"],
            ["쉘 형상", "오목한 곡면"],
        ],
        photos: [
            media("3DJwopKxPsVvTZzXe2yGpS2o8j0/27122-730_SDDL_SW-ROMIN-EVO-MIRROR-SADDLE-BLK-143_HERO.webp"),
            media("3DJwoa4pjAJkjKiftxVmGsNPmM2/27122-730_SDDL_SW-ROMIN-EVO-MIRROR-SADDLE-BLK-143_BOTTOM.webp"),
        ],
    },
    "sitero": {
        price: 128_000,
        specifications: [
            ["용도", "에어로 포지션"],
            ["레일", "크로몰리"],
            ["패딩", "레벨 2 PU 폼"],
        ],
        photos: [
            media("3DJwnqq5DkTIh0uuJsR81bXoa7I/27121-100_SDDL_SITERO-SADDLE-BLK-155_HERO.webp"),
            media("3DJwnhlyvxHj4XYp2lnHaOeQoDB/27121-100_SDDL_SITERO-SADDLE-BLK-155_BOTTOM.webp"),
        ],
    },
    "s-works-terra": {
        price: 48_000,
        specifications: [
            ["용도", "진흙 노면 사이클로크로스"],
            ["케이싱", "120 TPI"],
            ["컴파운드", "GRIPTON T7"],
        ],
        photos: [
            media("3DJXEE9zB2FmGBYHbkbicIzOTMc/00022-197_TIRE_SW-TERRA-2BR-TIRE-700X33_HERO.webp"),
            media("3DJXDiTyz4gJTD8l3RHDBMyPemN/00022-197_TIRE_SW-TERRA-2BR-TIRE-700X33_FRONT.webp"),
        ],
    },
    "tracer-tlr": {
        price: 65_000,
        specifications: [
            ["용도", "혼합 노면 그래블"],
            ["케이싱", "60 TPI 3겹 튜블리스 레디"],
            ["컴파운드", "GRIPTON T5"],
        ],
        photos: [
            media("3DJXOnaFGgEv1waKWt3O6FSKKIA/00025-434_TIRE_TRACER-TLR-ALLTERRAIN-GRAVEL-700X45C_HERO-PDP.webp"),
            media("3DJXOr0uRl70EW8hRm2FS2CKd3J/00025-434_TIRE_TRACER-TLR-ALLTERRAIN-GRAVEL-700X45C_FRONT.webp"),
        ],
    },
    "pathfinder-tlr": {
        price: 45_500,
        specifications: [
            ["용도", "고속 그래블"],
            ["케이싱", "60 TPI 3겹 튜블리스 레디"],
            ["컴파운드", "GRIPTON T2/T5"],
        ],
        photos: [
            media("3DJXQAyDhU7LMChk8XGWVSgwksB/00025-4490_TIRE_PATHFINDER-TLR-FAST-GRAVEL-BLK-700X40C_HERO-PDP.webp"),
            media("3DJXPrO2J8lXZ10odAgHtDvzcsq/00025-4490_TIRE_PATHFINDER-TLR-FAST-GRAVEL-BLK-700X40C_FRONT.webp"),
        ],
    },
    "terra-aero-clx": {
        price: 2_000_000,
        priceFrom: true,
        specifications: [
            ["용도", "그래블 레이싱"],
            ["림 깊이", "앞 50mm / 뒤 45mm"],
            ["휠셋 무게", "1,340g (테이프·밸브 포함)"],
        ],
        photos: [
            media("3DJxmR81ZlcRwlEcHZssncKsYkh/30026-621_WHL_TERRA-AERO-CLX-700C-FRONT-SATIN-CARBON-GLOSS_HERO-PDP_DARK.webp"),
            media("3DJxm2JKcsFUWwKqyEBpnnCGaj4/30026-621_WHL_TERRA-AERO-CLX-700C-FRONT-SATIN-CARBON-GLOSS_DEPTH_DARK.webp"),
        ],
    },
    "terra-c-iii": {
        price: 600_000,
        priceFrom: true,
        specifications: [
            ["규격", "700c 카본 클린처"],
            ["림 깊이 / 내폭", "25.5 / 27mm"],
            ["타이어 폭", "35–60mm"],
        ],
        photos: [
            media("3DvFh2pCnaTnvYfAxfPGtNC6fL2/30026-490_WHL_TERRA-C-III-700C-FRONT-SATIN-CARBON-SATIN_HERO-PDP.webp"),
            media("3DvFgvLsFpkazLF2JYYct8nYzJj/30026-490_WHL_TERRA-C-III-700C-FRONT-SATIN-CARBON-SATIN_DEPTH.webp"),
        ],
    },
    "terra-aero-cl": {
        price: 850_000,
        priceFrom: true,
        specifications: [
            ["규격", "700c 카본 클린처"],
            ["림 깊이", "앞 50mm / 뒤 45mm"],
            ["타이어 폭", "35–60mm"],
        ],
        photos: [
            media("3IVcogXdYmldIWPgHhShr9PxIZr/30026-610_WHL_TERRA-AERO-CL-700C-FRONT-SATIN-CARBON-SATIN_HERO-PDP.webp"),
            media("3IVcoVRawRVA8EC5VxxgL8ZWJrP/30026-610_WHL_TERRA-AERO-CL-700C-FRONT-SATIN-CARBON-SATIN_DEPTH.webp"),
        ],
    },
    "terra-cockpit": {
        price: 450_000,
        priceFrom: true,
        specifications: [
            ["구성", "그래블용 일체형 콕핏"],
            ["드롭 / 리치", "107 / 70mm"],
            ["플레어 / 스템 각도", "12° / -6°"],
        ],
        photos: [
            media("3DvFj4mTsxumLjpmMzSQF5TgFC4/21026-081_WHL_ROVAL-TERRA-COCKPIT-SATIN-CARBON-GLOSS-BLK-380MM-X-75MM-12_HERO-PDP_DARK.webp"),
            media("3DvFjTIAm9gpE7rqLh6CkBYXiaG/21026-081_WHL_ROVAL-TERRA-COCKPIT-SATIN-CARBON-GLOSS-BLK-380MM-X-75MM-12_FRONT_DARK.webp"),
        ],
    },
    "short-reach-alloy-flare": {
        price: 21_000,
        specifications: [
            ["소재", "6062 알루미늄"],
            ["드롭 / 리치", "119 / 70mm"],
            ["플레어", "12°"],
        ],
        photos: [
            media("3DJuAq8PbnLuf1Lsl3cBdcYaDTj/21023-324_CMPNT_COMP-ALLOY-SHORT-REACH-FLARE-RD-BAR-318X42_HERO.webp"),
            media("3DJuAgOdYiMNZwBQn1IWHtLPnZz/21023-324_CMPNT_COMP-ALLOY-SHORT-REACH-FLARE-RD-BAR-318X42_SIDE.webp"),
        ],
    },
    "power-comp-mimic": {
        price: 112_000,
        specifications: [
            ["지지 기술", "Body Geometry · MIMIC"],
            ["레일", "할로우 크로몰리"],
            ["너비", "143 / 155 / 168mm"],
        ],
        photos: [
            media("3DJwlxIT5Uk6cnboi4jTNn36VWf/27119-830_SDDL_POWER-COMP-WMN_BLK_HERO.webp"),
        ],
    },
    "power-mirror": {
        price: 600_000,
        specifications: [
            ["지지 기술", "Mirror"],
            ["너비", "143 / 155mm"],
        ],
        photos: [
            media("3DJwnXmqu7SwCSBagXFusNR3YCy/27120-850_SDDL_SW-POWER-CARBON-MAP3D-SADDLE-BLK-143_HERO.webp"),
            media("3DJwmzgH6WdMbMX0yqOwNfCRMdU/27120-850_SDDL_SW-POWER-CARBON-MAP3D-SADDLE-BLK-143_BOTTOM.webp"),
        ],
    },
};
