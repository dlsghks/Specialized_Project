import type { Product, ProductDetailData, ProductSize } from "./productTypes";

type Spec = { label: string; value: string; example?: boolean };
type SpecPair = readonly [label: string, value: string];
type Geometry = NonNullable<ProductDetailData["geometry"]>;

const bikeSpecs: Readonly<Partial<Record<string, readonly SpecPair[]>>> = {
    로드: [["프레임", "알루미늄"], ["포크", "카본"], ["타이어", "700 × 28c"], ["구동계", "2 × 11단"], ["브레이크", "유압 디스크"]],
    그래블: [["프레임", "알루미늄"], ["포크", "카본"], ["타이어", "700 × 40c"], ["구동계", "1 × 11단"], ["브레이크", "유압 디스크"]],
    산악: [["프레임", "알루미늄"], ["포크", "서스펜션 포크"], ["타이어", "29 × 2.35인치"], ["구동계", "1 × 12단"], ["브레이크", "유압 디스크"]],
    액티브: [["프레임", "알루미늄"], ["포크", "리지드 포크"], ["타이어", "700 × 38c"], ["구동계", "1 × 9단"], ["브레이크", "디스크 브레이크"]],
    아동용: [["프레임", "알루미늄"], ["포크", "리지드 포크"], ["타이어", "20 × 2.0인치"]],
};

const equipmentSpecs: Readonly<Partial<Record<string, readonly SpecPair[]>>> = {
    타이어: [["트레드", "다목적 트레드"], ["케이싱", "보강 케이싱"], ["비드", "폴딩 비드"]],
    휠: [["림", "카본 림"], ["스포크", "스테인리스 스틸"], ["용도", "로드 라이딩"]],
    핸들바: [["형상", "컴팩트 드롭"], ["소재", "알루미늄"], ["마감", "무광"]],
    안장: [["패딩", "경량 폼"], ["레일", "합금 레일"], ["형상", "중앙 압력 완화 채널"]],
    헬멧: [["구조", "인몰드 셸"], ["핏 조절", "후면 다이얼"], ["스트랩", "길이 조절식"]],
    슈즈: [["갑피", "합성 소재"], ["핏 조절", "다이얼 방식"], ["아웃솔", "복합 소재"]],
};

const equivalentLabels: Readonly<Partial<Record<string, string>>> = {
    "포크 / 서스펜션": "포크",
    서스펜션: "포크",
    "타이어 규격": "타이어",
    "브레이크 방식": "브레이크",
};

const geometryExample: Readonly<Partial<Record<string, readonly [number, number, number, number]>>> = {
    로드: [530, 370, 535, 990],
    그래블: [555, 375, 540, 1020],
    산악: [595, 400, 565, 1110],
    액티브: [565, 380, 550, 1030],
    아동용: [380, 300, 415, 820],
};

export function standardProductSpecs(product: Product, page: ProductDetailData, options: readonly ProductSize[]) {
    const { category } = product;
    const examples = product.group === "프레임셋" ? [["프레임", "카본"], ["포크", "카본"]] as const
        : bikeSpecs[category] ?? equipmentSpecs[category] ?? [["소재", "복합 소재"], ["마감", "무광"]];
    const rows = new Map<string, Spec>();
    for (const [label, value] of [["용도", category], ...(page.highlights ?? []), ...(page.specifications ?? [])]) {
        rows.set(equivalentLabels[label] ?? label, { label, value });
    }
    for (const [label, values] of Object.entries(product.filters ?? {})) {
        if (values.length && !rows.has(label) && label !== "사이즈") rows.set(label, { label, value: values.join(" · ") });
    }
    if (options.length) rows.set("사이즈", { label: "사이즈", value: options.join(" · ") });
    for (const [label, value] of examples) {
        const material = label === "프레임" ? rows.get("소재") : undefined;
        if (!rows.has(label)) rows.set(label, material ? { label, value: material.value } : { label, value, example: true });
    }

    const priorities = ["용도", "프레임", "타이어", "포크", "구동계", "브레이크"];
    const highlights = [...new Set([...priorities, ...rows.keys()])]
        .flatMap((label) => rows.get(label) ?? []).slice(0, 6);
    const technical = [...new Set(["포크", "브레이크", "타이어", "카세트", ...rows.keys()])]
        .filter((label) => !["용도", "분류", "사이즈", "컬러"].includes(label))
        .flatMap((label) => rows.get(label) ?? []).slice(0, 4);

    let exampleGeometry: Geometry | undefined;
    const dimensions = geometryExample[category];
    if (!page.geometry?.rows.length && dimensions) {
        const sizes = options.length ? options : ["S", "M", "L"];
        const labels = ["스택 (mm)", "리치 (mm)", "수평 탑튜브 길이 (mm)", "휠베이스 (mm)"];
        const increments = [14, 10, 13, 16];
        exampleGeometry = {
            sizes,
            rows: labels.map((label, i) => ({
                label,
                values: sizes.map((_, j) => dimensions[i] + increments[i] * j),
            })),
        };
    }
    const detailOrder = ["프레임", "포크", "구동계", "카세트", "브레이크", "타이어"];
    const detail = [...new Set([...detailOrder, ...rows.keys()])].flatMap((label) => rows.get(label) ?? []);
    return { rows: detail, highlights, technical, exampleGeometry };
}
