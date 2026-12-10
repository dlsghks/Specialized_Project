// 스페셜라이즈드 공식 로드 사이즈표 (키 범위 → 프레임 사이즈)
export type SizeChartRow = { size: string; cm: [number, number]; inch: [number, number] };

export const roadSizeChart: SizeChartRow[] = [
    { size: "44", cm: [142, 155], inch: [56, 61] },
    { size: "49", cm: [155, 163], inch: [61, 64] },
    { size: "52", cm: [163, 170], inch: [64, 67] },
    { size: "54", cm: [170, 175], inch: [67, 69] },
    { size: "56", cm: [175, 180], inch: [69, 71] },
    { size: "58", cm: [180, 188], inch: [71, 74] },
    { size: "61", cm: [188, 196], inch: [74, 77] },
];

export type SizeUnit = "cm" | "inch";

// 경계값은 큰 사이즈 쪽으로 넣고, 마지막 구간은 최댓값까지 포함한다.
export const sizeForHeight = (height: number, unit: SizeUnit, chart = roadSizeChart) =>
    chart.find((row, index) => {
        const [min, max] = row[unit];
        return height >= min && (height < max || (index === chart.length - 1 && height <= max));
    });
