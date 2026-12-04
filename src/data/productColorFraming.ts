import type { PhotoFraming } from "./photoFraming";
import type { ProductPhoto } from "./productTypes";

// Match the outline height and center of each color in the 16:9 gallery frame.
// Close-ups and alternate views retain their individual crop unless calibrated here.
const colorFraming: Readonly<Record<string, Record<string, Record<string, PhotoFraming>>>> = {
    "220707": {
        "Gunmetal/Ano Black": { hero: { scale: 0.8012 } },
    },
    "4221532": {
        "Gloss Carbon Cyan Blue": { hero: { scale: 1.7242, y: 0.14 } },
    },
    "4221542": {
        "Gloss Birch / Dusky Pink": { hero: { scale: 1.5862 } },
        "Gloss Dune White / Chaos Pearl": { hero: { scale: 0.8687 } },
        "Gloss Carbon / Metallic Dark Navy": { hero: { scale: 0.8687 } },
        "Gloss Dove Grey / Smoke": { hero: { scale: 0.871, y: 0.17 } },
        "Gloss Seafom / Obsidian": { hero: { scale: 0.8695 } },
    },
    "4221563": {
        "Satin Carbon": { hero: { scale: 1.5885, y: 0.13 } },
    },
    "4292996": {
        "Gloss Red Tint Silver Dust": { hero: { scale: 1.5771 } },
    },
    "4293529": {
        "Gloss Vivid Red": { hero: { scale: 1.0026 } },
    },
    "4293534": {
        "Gloss White": { hero: { scale: 1.0016 } },
    },
    "4293537": {
        "Gloss Carbon": { hero: { scale: 1.0299, y: -0.97 } },
        "Gloss Vivid Red / Tarmac Black": { hero: { scale: 1.0772 } },
        "Gloss Dove Grey": { hero: { scale: 1.0385 } },
        "Gloss White Silver Metallic": { hero: { scale: 1.0307, y: -0.94 } },
    },
    "4294829": {
        "Redwood Metallic": { hero: { scale: 0.9199 }, "앞 사선": { scale: 0.9209 }, "뒤 사선": { scale: 0.9219, y: 0.32 } },
    },
    "1000094913": {
        "Black": { hero: { scale: 0.8757, x: 2.97 } },
    },
    "1000135009": {
        "White": { hero: { scale: 1.9212, x: 3.59, y: -0.62 } },
        "Black": { hero: { scale: 0.9759, x: 3.55, y: 1.36 } },
    },
    "1000207922": {
        "Black/Black Reflective": { hero: { scale: 1.1963, y: -1.81 } },
        "Amber Glow": { hero: { scale: 0.9205, y: 3.98 } },
        "Gloss Flo Red/Matte Black": { hero: { scale: 0.8919, y: 2.53 } },
        "Gloss Sand": { hero: { scale: 0.8907, y: 2.47 } },
        "Satin White": { hero: { scale: 0.8824, x: -3.32, y: 2.05 } },
    },
    "1000208618": {
        "White": { hero: { scale: 1.1218, y: 2.87 } },
        "Black": { hero: { scale: 1.0112, y: 2.84 } },
        "Deep Marine Metallic": { hero: { scale: 0.9527, y: -0.79 } },
    },
    "1000208938": {
        "Pine Green": { hero: { scale: 1.2266, y: 3.56 } },
        "Black": { hero: { scale: 0.9346, y: 1.23 } },
        "White": { hero: { scale: 0.9355, y: 1.22 } },
        "White/Black": { hero: { scale: 0.9343, y: 1.16 } },
        "White Sage Metallic": { hero: { scale: 0.9344, y: 1.22 } },
    },
    "1000217829": {
        "Bottle Green": { hero: { scale: 1.0754 } },
    },
    "fast-trak": {
        "Black": { hero: { scale: 1.0055, y: -1.28 } },
        "Tan Sidewall": { hero: { scale: 0.9637, x: 0.84, y: 0.81 } },
    },
};

export function frameColorGallery(productId: string, color: string | undefined, gallery: readonly ProductPhoto[]): readonly ProductPhoto[] {
    const adjustments = color ? colorFraming[productId]?.[color] : undefined;
    if (!adjustments) return gallery;

    return gallery.map((photo, index) => {
        const framing = adjustments[index === 0 ? "hero" : photo.label];
        return framing ? { ...photo, framing } : photo;
    });
}
