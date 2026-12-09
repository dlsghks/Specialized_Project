import type { Product, ProductDetailData } from "./productTypes";

// Specialized Korea sale listing snapshot, 2026-11-30.
const listings = [
    ["4221563", "S-Works Aethos 2 · SRAM RED AXS", "로드", 14875000, 17500000, "/kr/ko/%EC%97%90%EC%8A%A4%EC%9B%8D%EC%8A%A4-%EC%97%90%EC%9D%B4%ED%86%A0%EC%8A%A42-s-works-aethos-2-sram-red-axs/p/4221563?color=5446308-4221563", "https://resources.specialized.com/image/97226-02_AETHOS-SW-AXS-CARB-DLMMET_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000297900", "Eliminator Grid Gravity Radial T7/T9 TLR", "타이어", 59500, 85000, "/kr/ko/eliminator-grid-gravity-radial-t7t9-tlr/p/1000297900?color=1000297905-1000297900", "https://resources.specialized.com/image/00125-3273_TIRE_ELIMINATOR-GRID-TRAIL-T7-BLK-29X2.4_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000208618", "Propero 4", "헬멧", 161500, 190000, "/kr/ko/propero-4/p/1000208618?color=1000208628-1000208618", "https://resources.specialized.com/image/60124-171_HLMT_PROPERO-4-HLMT-CE-WHT-M_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["4221542", "Tarmac SL7 Sport", "로드", 2730000, 3900000, "/kr/ko/%ED%83%80%EB%A7%89-sl7-%EC%8A%A4%ED%8F%AC%EC%B8%A0-tarmac-sl7-sport-shimano-105/p/4221542?color=5465277-4221542", "https://resources.specialized.com/image/90625-66_TARMAC-SL7-SPORT-DSKPNK-BRCH_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000150973", "Power EVO Pro with Mirror", "안장", 360000, 450000, "/kr/ko/power-evo-pro-with-mirror/p/1000150973?color=1000150975-1000150973", "https://resources.specialized.com/image/27126-670_SDDL_POWER-EVO-PRO-MIRROR-SADDLE-BLK_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000135009", "Torch 2.0 Road Shoes", "슈즈", 147000, 210000, "/kr/ko/torch-20-road-shoes/p/1000135009?color=1000138019-1000135009", "https://resources.specialized.com/image/61023-334_SHOE_TORCH-20-RD-SHOE-WHT-44_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["4221532", "S-Works Epic World Cup", "산악", 16110000, 17900000, "/kr/ko/s-works-epic-world-cup-sram-xx-sl-axs-rockshox-ultimate-flight-attendant/p/4221532?color=5446102-4221532", "https://resources.specialized.com/image/93126-00_EPIC-WC-SW-CARB-BLUPRL-METWHTSIL_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000256681", "Roval Alpinist Cockpit II", "핸들바", 525000, 750000, "/kr/ko/roval-alpinist-cockpit-ii/p/1000256681?color=1000256686-1000256681", "https://resources.specialized.com/image/21026-030_WHL_ROVAL-ALPINIST-II-RD-COCKPIT-SATIN-CARBON-GLOSS-BLK-380MM-X-80MM-4_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["199014", "Men’s Trail Gloves", "장갑", 27300, 39000, "/kr/ko/mens-trail-gloves/p/199014?color=317654-199014", "https://resources.specialized.com/image/67121-400_GLV_TRAIL-GLOVE-LF-MEN-BLK-M_PLP-HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["4221796", "Allez", "로드", 960000, 1200000, "/kr/ko/%EC%95%8C%EB%A0%88-allez/p/4221796?color=5368180-4221796", "https://resources.specialized.com/image/90022-74_ALLEZ-E5-DISC-LGNBLU-CLGRY-BLZ_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000234003", "Butcher Grid Trail T9 TLR", "타이어", 56000, 80000, "/kr/ko/butcher-grid-trail-t9-tlr-trail-tire/p/1000234003?color=1000234008-1000234003", "https://resources.specialized.com/image/00125-0032_TIRE_BUTCHER-GRID-TRAIL-T9-BLK-29X2.4_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000208938", "S-Works Prevail 3", "헬멧", 180000, 360000, "/kr/ko/s-works-prevail-3/p/1000208938?color=1000208944-1000208938", "https://resources.specialized.com/image/60924-101_HLMT_SW-PREVAIL-3-HLMT-CE-PNE-GRN_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000148879", "S-Works Phenom with Mirror", "안장", 420000, 600000, "/kr/ko/%EC%97%90%EC%8A%A4%EC%9B%8D%EC%8A%A4-%ED%8E%98%EB%86%88-%EB%AF%B8%EB%9F%AC-s-works-phenom-with-mirror/p/1000148879?color=1000148881-1000148879", "https://resources.specialized.com/image/27223-2503_SDDL_SW-PHENOM-MIRROR-SADDLE-BLK-143_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["216654", "Men’s Prime Wind Vest", "의류", 126000, 210000, "/kr/ko/mens-prime-wind-vest/p/216654?color=349095-216654", "https://resources.specialized.com/image/64422-021_APP_PRIME-WIND-VEST-MEN-BRCHWHT-M_PLP-HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["4292996", "Tarmac SL8 Comp", "로드", 4675000, 5500000, "/kr/ko/%ED%83%80%EB%A7%89-sl8-%EC%BD%A4%ED%94%84-tarmac-sl8-comp/p/4292996?color=5467816-4292996", "https://resources.specialized.com/image/94926-58_TARMAC-SL8-COMP-AXS-REDTNT-SILDST_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000233896", "Fast Trak Flex Lite T5/T7 TLR", "타이어", 48300, 69000, "/kr/ko/fast-trak-flex-lite-t5t7-tlr-xc-tire/p/1000233896?color=1000233901-1000233896", "https://resources.specialized.com/image/00125-4111_TIRE_FAST-TRAK-FLEX-LITE-T5T7-TLR-BLK-29X2.35_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000207922", "Align II", "헬멧", 63750, 75000, "/kr/ko/align-ii/p/1000207922?color=1000207926-1000207922", "https://resources.specialized.com/image/60821-104_HLMT_ALIGN-II-HLMT-MIPS-CE-BLK-BLKREFL-S-M_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["220707", "Supacaz Super Sticky Kush Tape Gravel", "액세서리", 44100, 49000, "/kr/ko/supacaz-super-sticky-kush-tape-gravel/p/220707?color=361255-220707", "https://resources.specialized.com/image/25522-352_SUPERSTCKYKUSH-GRAVEL-SUPACAZ-COFFEE-BLCK_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000217829", "Ambush 3", "헬멧", 229500, 270000, "/kr/ko/ambush-3/p/1000217829?color=1000217842-1000217829", "https://resources.specialized.com/image/60224-146_HLMT_AMBUSH-3-HLMT-CE-GRN_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000148806", "Power Expert with Mirror", "안장", 200000, 250000, "/kr/ko/%ED%8C%8C%EC%9B%8C-%EC%9D%B5%EC%8A%A4%ED%8D%BC%ED%8A%B8-%EB%AF%B8%EB%9F%AC-power-expert-with-mirror/p/1000148806?color=1000148808-1000148806", "https://resources.specialized.com/image/27123-860_SDDL_POWER-EXPERT-MIRROR-SADDLE-BLK-143_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["220884", "Specialized/Fjällräven Cave Drybag", "액세서리", 49500, 99000, "/kr/ko/specializedfj%C3%A4llr%C3%A4ven-cave-drybag/p/220884?color=362068-220884", "https://resources.specialized.com/image/41123-650_BAG_S-F-CAVE-DRYBAG-BLK-ONE-SIZE_PLP-HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["1000094913", "Softshell Deep Winter Gloves", "장갑", 55300, 79000, "/kr/ko/softshell-deep-winter-gloves/p/1000094913?color=1000094939-1000094913", "https://resources.specialized.com/image/67223-301_APP_SOFTSHELL-DEEP-WINTER-GLOVE-LF-HYP_PLP-HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
    ["172045", "CPRO2 Trigger", "펌프", 23100, 33000, "/kr/ko/cpro2-trigger/p/172045?color=266654-172045", "https://resources.specialized.com/image/4722-405_PUMP_AIR-TOOL-CPRO2-TRIGGER-BLK_HERO-SQUARE?fit=max&w=1280&h=1280&q=85&fm=webp"],
] as const;

// The product URLs below link to the manufacturer's complete specifications.
const saleSpecifications: Readonly<Partial<Record<string, ProductDetailData["specifications"]>>> = {
    "1000208618": [
        ["충격 관리 시스템", "Mips Evolve"],
        ["핏 조절", "FS3 핏 시스템 및 후두부 조절"],
        ["통기 구조", "마이크로 채널과 후면 통풍구"],
        ["KC 인증번호", "B533R5066-23006"],
    ],
    "1000135009": [
        ["밑창", "직조 카본"],
        ["조임 장치", "BOA Li2 다이얼 1개"],
        ["갑피", "레이저 타공 처리한 이음매 없는 합성 소재"],
        ["클릿 장착 방식", "3볼트"],
    ],
    "4221542": [
        ["프레임", "Tarmac SL7 FACT 9r 카본"],
        ["포크", "FACT 카본"],
        ["구동계", "Shimano 105 12단 기계식"],
        ["브레이크", "Shimano 105 유압식 디스크"],
        ["휠", "DT R470 Disc"],
        ["타이어", "Turbo Pro 700 × 26"],
    ],
};

export const officialSaleListings: readonly Product[] = listings.map(
    ([id, name, category, price, listPrice, path, image]) => ({
        id, name, category, price, listPrice, image,
        page: {
            purchaseUrl: `https://www.specialized.com${path}`,
            officialPriceReference: true,
            highlights: saleSpecifications[id]?.slice(0, 3),
            specifications: saleSpecifications[id],
        },
    }),
);

// Equipment can suit multiple riding disciplines.
export const saleEquipmentDisciplines: Readonly<Partial<Record<string, readonly string[]>>> = {
    "1000297900": ["mountain"],
    "1000297914": ["mountain"],
    "1000208618": ["road", "gravel"],
    "1000150973": ["road", "gravel", "mountain"],
    "1000135009": ["road"],
    "1000256681": ["road"],
    "199014": ["mountain", "gravel"],
    "1000234003": ["mountain"],
    "1000208938": ["road"],
    "1000148879": ["road", "gravel", "mountain"],
    "216654": ["road", "gravel"],
    "1000233896": ["mountain"],
    "1000207922": ["road", "gravel", "city"],
    "220707": ["gravel"],
    "1000217829": ["mountain"],
    "1000148806": ["road", "gravel", "city"],
    "220884": ["gravel", "city"],
    "1000094913": ["road", "gravel", "mountain", "city"],
    "172045": ["road", "gravel", "mountain", "city"],
};
