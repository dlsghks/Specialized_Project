// Fit the visible product silhouette rather than the original studio canvas.
type Bounds = { left: number; top: number; right: number; bottom: number };
const cache = new Map<string, Bounds | null>();
const horizontal = new Set(["핸들바", "안장", "슈즈"]);
const upright = new Set(["휠", "타이어", "물통 케이지", "의류"]);
const categories = new Set(["로드", "산악", "그래블", "액티브", "아동용", "프레임셋"]);

export const isEquipmentImage = (category: string) => !categories.has(category);

function measure(image: HTMLImageElement): Bounds | null {
    const key = image.currentSrc || image.src;
    if (cache.has(key)) return cache.get(key) ?? null;
    const width = Math.max(1, Math.round(320 * image.naturalWidth / Math.max(image.naturalWidth, image.naturalHeight)));
    const height = Math.max(1, Math.round(320 * image.naturalHeight / Math.max(image.naturalWidth, image.naturalHeight)));
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    try {
        ctx.drawImage(image, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const corners = [0, (width - 1) * 4, (height - 1) * width * 4, (width * height - 1) * 4];
        const transparent = corners.some(i => data[i + 3] < 32);
        const matte = [0, 1, 2].map(c => corners.reduce((sum, i) => sum + data[i + c], 0) / 4);
        const uniform = corners.every(i => matte.every((v, c) => Math.abs(data[i + c] - v) < 24));
        if (!transparent && !uniform) { cache.set(key, null); return null; }
        const rows = new Uint32Array(height), cols = new Uint32Array(width);
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            if (data[i + 3] < 32) continue;
            if (!transparent && Math.max(...matte.map((v, c) => Math.abs(data[i + c] - v))) < 24) continue;
            rows[y]++; cols[x]++;
        }
        const first = (a: Uint32Array) => a.findIndex(v => v >= 2);
        const last = (a: Uint32Array) => { for (let i = a.length - 1; i >= 0; i--) if (a[i] >= 2) return i; return -1; };
        const l = first(cols), r = last(cols), t = first(rows), b = last(rows);
        const bounds = l >= 0 && t >= 0 && r - l >= 5 && b - t >= 5 ? { left:l/width, right:(r+1)/width, top:t/height, bottom:(b+1)/height } : null;
        if (cache.size >= 256) cache.clear();
        cache.set(key, bounds);
        return bounds;
    } catch { cache.set(key, null); return null; }
}

// Measured from the supplied catalog screenshot: card height 328px.
// Match visible tire and wheel heights to 264px, not the source canvas.
const screenshotCorrections: Record<string, number> = {
    "rapidair-tlr": 264 / 176,
    "mondo": 264 / 272,
    "rapide-clx-iii": 264 / 138,
    "roval-321-disc": 264 / 252,
    // Match saddle silhouette widths to 470px in the 653px reference card.
    "power-evo-mirror": 470 / 402,
    "power-arc-expert": 470 / 470,
    "s-works-power": 470 / 494,
};

export function fitEquipmentImage(image: HTMLImageElement, category: string, id: string) {
    if (!image.naturalWidth || !image.naturalHeight) return;
    const bounds = measure(image);
    const targetW = horizontal.has(category) ? .72 : upright.has(category) ? .68 : .76;
    const targetH = horizontal.has(category) ? .82 : .83;
    const ratio = image.naturalWidth / image.naturalHeight;
    const slotRatio = 1.5;
    const iw = Math.min(1, ratio / slotRatio), ih = Math.min(1, slotRatio / ratio);
    const b = bounds ?? { left: 0, right: 1, top: 0, bottom: 1 };
    const baseScale = Math.min(2.5, targetW / ((b.right-b.left)*iw), targetH / ((b.bottom-b.top)*ih));
    const scale = bounds ? baseScale : baseScale * (screenshotCorrections[id] ?? 1);
    const x = (.5-(b.left+b.right)/2)*iw*scale*100;
    const y = (.5-(b.top+b.bottom)/2)*ih*scale*100;
    image.style.transform = `translate(${x}%, ${y}%) scale(${scale})`;
}
