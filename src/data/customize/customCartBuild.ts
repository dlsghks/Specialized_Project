import { customizeBikes, type FrameColor } from "./customizeBikes";
import { partSteps, type PartCatalog, type PartKind } from "./customizeParts";

export const engravingFonts = ["이탤릭", "스탠다드", "라이트"] as const;
export type EngravingFont = typeof engravingFonts[number];

export type Build = {
    engraving?: { text: string; font: EngravingFont };
    size: number | string | null;
    color: number | null;
    parts: Partial<Record<PartKind, string | null>>;
};

export function restoreBuild(saved: Partial<Build> | null, sizes: (number | string)[], colors: FrameColor[], catalog: PartCatalog, confirmedParts = 0): Build {
    const parts: Build["parts"] = {};
    partSteps.forEach(({ key }, index) => {
        const choice = saved?.parts?.[key];
        if (choice === null || (choice && catalog[key].some(({ id }) => id === choice))) {
            parts[key] = choice;
        } else if (!saved?.parts && index < confirmedParts) {
            parts[key] = null;
        }
    });

    return {
        size: saved?.size != null && sizes.includes(saved.size) ? saved.size : null,
        color: typeof saved?.color === "number" && Number.isInteger(saved.color) && colors[saved.color] ? saved.color : null,
        parts,
        engraving: saved?.engraving && engravingFonts.includes(saved.engraving.font) ? { text: String(saved.engraving.text ?? "").toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 12), font: saved.engraving.font } : undefined,
    };
}

export function customCartBuild(id: string) {
    if (!id.startsWith('["custom",')) return null;
    try {
        const data: unknown = JSON.parse(id);
        if (!Array.isArray(data) || (data.length !== 4 + partSteps.length && data.length !== 5 + partSteps.length)) return null;
        const [, bikeId, size, colorName, ...choices] = data;
        const bike = customizeBikes.find((entry) => entry.id === bikeId);
        if (!bike || !bike.sizes.includes(size)) return null;
        const color = bike.colors.findIndex((entry) => entry.name === colorName);
        if (color < 0) return null;
        const build = restoreBuild({ size, color, parts: Object.fromEntries(partSteps.map(({ key }, index) => [key, choices[index]])), engraving: choices[partSteps.length] }, bike.sizes, bike.colors, bike.parts);
        if (partSteps.some(({ key }) => build.parts[key] === undefined)) return null;
        return { bikeId: bike.id, build };
    } catch {
        return null;
    }
}
