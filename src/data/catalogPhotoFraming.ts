// Fit the visible product silhouette rather than the original studio canvas.
type Bounds = { left: number; top: number; right: number; bottom: number };
const fullImage: Bounds = { left: 0, top: 0, right: 1, bottom: 1 };
// Measured bounds for the sale bike thumbnails. The CDN can serve these
// images without pixel access, so use the same framing in either case.
const saleBikeBounds: Readonly<Partial<Record<string, Bounds>>> = {
    "97226-02": { left: .05, top: .225, right: .9531, bottom: .7719 },
    "90625-66": { left: .05, top: .225, right: .95, bottom: .7719 },
    "93126-00": { left: .05, top: .25, right: .95, bottom: .7469 },
    "90022-74": { left: .05, top: .2313, right: .95, bottom: .7688 },
    "94926-58": { left: .05, top: .225, right: .95, bottom: .7719 },
};
const cache = new Map<string, Bounds | null>();
const horizontal = new Set(["핸들바", "안장", "슈즈", "헬멧"]);
const upright = new Set(["휠", "타이어", "물통 케이지", "의류", "펌프"]);
const bikeCategories = new Set(["로드", "산악", "그래블", "액티브", "아동용", "프레임셋"]);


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
        const transparent = corners.every(i => data[i + 3] < 32);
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
        if (cache.size >= 256) cache.delete(cache.keys().next().value ?? key);
        cache.set(key, bounds);
        return bounds;
    } catch { return null; }
}

// Set a shared visual baseline for each shape while keeping its original proportions.
export function fitCatalogImage(image: HTMLImageElement, category: string): void {
    const slot = image.parentElement;
    if (!slot || !image.naturalWidth || !image.naturalHeight || !slot.clientWidth || !slot.clientHeight) return;

    const slotRatio = slot.clientWidth / slot.clientHeight;
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const containedWidth = Math.min(1, imageRatio / slotRatio);
    const containedHeight = Math.min(1, slotRatio / imageRatio);
    const salePhotoCode = (image.currentSrc || image.src).match(
        /^https:\/\/resources\.specialized\.com\/image\/(\d+-\d+)_.*_HERO-SQUARE(?:\?|$)/,
    )?.[1];
    const bounds = (salePhotoCode ? saleBikeBounds[salePhotoCode] : undefined) ?? measure(image) ?? fullImage;

    const [targetWidth, targetHeight] = bikeCategories.has(category) ? [.86, .76]
        : horizontal.has(category) ? [.78, .76]
            : upright.has(category) ? [.74, .82]
                : [.78, .8];
    const visibleWidth = (bounds.right - bounds.left) * containedWidth;
    const visibleHeight = (bounds.bottom - bounds.top) * containedHeight;
    const scale = Math.min(3, targetWidth / visibleWidth, targetHeight / visibleHeight);
    const x = (.5 - (bounds.left + bounds.right) / 2) * containedWidth * scale * 100;
    const y = (.5 - (bounds.top + bounds.bottom) / 2) * containedHeight * scale * 100;
    image.style.transform = `translate(${x}%, ${y}%) scale(${scale})`;
}
