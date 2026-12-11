import type { SyntheticEvent } from "react";
import type { PhotoBackgroundSeed, ProductPhoto } from "../../data/productTypes";

const processedPhotos = new Map<string, string | undefined>();

// Sample the studio backdrop and unblend the antialiased foreground edges.
export function removePhotoBackground(image: HTMLImageElement, preserveForeground = false, backgroundSeeds: readonly PhotoBackgroundSeed[] = [], lightOnly = false): string | undefined {
    const canvas = document.createElement("canvas");
    const { naturalWidth: width, naturalHeight: height } = image;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context || !width || !height) return;

    context.drawImage(image, 0, 0);
    const frame = context.getImageData(0, 0, width, height);
    const { data } = frame;
    const corners = [0, 4 * (width - 1), 4 * width * (height - 1), data.length - 4];
    if (corners.some((offset) => data[offset + 3] !== 255)) return;

    const matte = [0, 1, 2].map((channel) =>
        corners.reduce((sum, offset) => sum + data[offset + channel], 0) / corners.length);
    const light = Math.min(...matte) >= 205;
    const dark = Math.max(...matte) < 75;
    const variation = Math.max(...corners.flatMap((offset) =>
        matte.map((value, channel) => Math.abs(data[offset + channel] - value))));
    if ((!light && (lightOnly || !dark)) || Math.max(...matte) - Math.min(...matte) > 10 ||
        variation > (light ? 16 : 4)) return;

    const transparentDistance = dark ? 4 : variation > 8 ? 24 : 5;
    const opaqueDistance = dark ? 11 : variation > 8 ? 64 : 30;

    const distanceFromMatte = (i: number) => Math.max(
        Math.abs(data[i] - matte[0]), Math.abs(data[i + 1] - matte[1]), Math.abs(data[i + 2] - matte[2]),
    );

    let background: Uint8Array | undefined;
    if (preserveForeground) {
        background = new Uint8Array(width * height);
        const mask = background;
        const queue = new Uint32Array(mask.length);
        const maxSeedDistance = light ? Math.min(transparentDistance, 8) + 1 : opaqueDistance;
        let head = 0, tail = 0;
        const visit = (pixel: number, mark: number) => {
            const offset = pixel * 4;
            if (mask[pixel] || data[offset + 3] !== 255 || distanceFromMatte(offset) >= maxSeedDistance) return;
            mask[pixel] = mark;
            queue[tail++] = pixel;
        };
        const flood = (mark: number) => {
            while (head < tail) {
                const pixel = queue[head++];
                if (pixel % width > 0) visit(pixel - 1, mark);
                if (pixel % width < width - 1) visit(pixel + 1, mark);
                if (pixel >= width) visit(pixel - width, mark);
                if (pixel < width * (height - 1)) visit(pixel + width, mark);
            }
        };
        for (let x = 0; x < width; x++) { visit(x, 1); visit((height - 1) * width + x, 1); }
        for (let y = 0; y < height; y++) { visit(y * width, 1); visit(y * width + width - 1, 1); }
        for (const [x, y] of backgroundSeeds) visit(Math.floor(y * height) * width + Math.floor(x * width), 1);
        flood(1);

        if (light) {
            // Enclosed pieces of the same matte, such as windows between spokes.
            // Require a flat interior so fine lettering and highlights stay opaque.
            const radius = Math.max(1, Math.round(Math.min(width, height) / 360));
            const minimumArea = Math.max(12, Math.round(mask.length * .000025));
            for (let pixel = 0; pixel < mask.length; pixel++) {
                if (mask[pixel] || distanceFromMatte(pixel * 4) >= maxSeedDistance) continue;
                head = 0;
                tail = 0;
                visit(pixel, 2);
                flood(2);
                if (tail < minimumArea) continue;
                const flat = queue.subarray(0, tail).some((p) =>
                    p % width >= radius && p % width < width - radius &&
                    p >= radius * width && p < mask.length - radius * width &&
                    [-radius, radius, -radius * width, radius * width].every((delta) =>
                        mask[p + delta] === 2 && distanceFromMatte((p + delta) * 4) <= maxSeedDistance - 2));
                if (flat) for (let i = 0; i < tail; i++) mask[queue[i]] = 1;
            }
        }
    }

    // Keep edge estimates independent of pixels already processed in this pass.
    const original = light && background ? data.slice() : data;
    for (let i = 0; i < data.length; i += 4) {
        const pixel = i / 4;
        const distance = distanceFromMatte(i);
        if (data[i + 3] !== 255) continue;
        let alpha: number;
        if (light && background && background[pixel] !== 1) {
            if (distance >= 85) continue;
            const x = pixel % width;
            const besideMatte =
                (x > 0 && background[pixel - 1] === 1) ||
                (x < width - 1 && background[pixel + 1] === 1) ||
                background[pixel - width] === 1 || background[pixel + width] === 1;
            if (!besideMatte) continue;
            // Use nearby product color to estimate coverage at the edge. A bright
            // compression artifact on a light matte should not become opaque.
            let nearestContrast = 0;
            for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    const neighborX = x + dx;
                    const neighborY = Math.floor(pixel / width) + dy;
                    if (neighborX < 0 || neighborX >= width || neighborY < 0 || neighborY >= height) continue;
                    const neighbor = neighborY * width + neighborX;
                    if (background[neighbor] === 1) continue;
                    const offset = neighbor * 4;
                    nearestContrast = Math.max(nearestContrast,
                        matte[0] - original[offset], matte[1] - original[offset + 1], matte[2] - original[offset + 2]);
                }
            }
            const darker = Math.max(matte[0] - data[i], matte[1] - data[i + 1], matte[2] - data[i + 2]);
            alpha = nearestContrast >= 85
                ? Math.max(0, Math.min(1, darker / nearestContrast))
                : Math.max(...matte.map((channel, c) => {
                    const difference = data[i + c] - channel;
                    return difference < 0 ? -difference / channel : difference / Math.max(1, 255 - channel);
                }));
        } else {
            if ((background && background[pixel] !== 1) || distance >= opaqueDistance) continue;
            alpha = Math.max(0, (distance - transparentDistance) / (opaqueDistance - transparentDistance));
        }
        data[i + 3] = Math.round(alpha * 255);
        if (alpha === 0) continue;
        for (let channel = 0; channel < 3; channel += 1) {
            data[i + channel] = matte[channel] + (data[i + channel] - matte[channel]) / alpha;
        }
    }
    context.putImageData(frame, 0, 0);
    return canvas.toDataURL("image/png");
}

export function preparePhoto(image: HTMLImageElement, photo: Pick<ProductPhoto, "removeBackground" | "preserveForeground" | "backgroundSeeds"> = {}) {
    if (image.src.startsWith("data:") || image.dataset.photoWithoutCors) return false;
    const key = JSON.stringify([image.currentSrc || image.src, photo.removeBackground, photo.preserveForeground, photo.backgroundSeeds]);
    if (!processedPhotos.has(key)) {
        if (processedPhotos.size >= 12) processedPhotos.delete(processedPhotos.keys().next().value!);
        let processed: string | undefined;
        try {
            processed = removePhotoBackground(image, photo.preserveForeground ?? true, photo.backgroundSeeds, !photo.removeBackground);
        } catch { /* Leave a readable original when pixel access is unavailable. */ }
        processedPhotos.set(key, processed);
    }
    const transparent = processedPhotos.get(key);
    if (!transparent) return false;
    image.removeAttribute("srcset");
    image.src = transparent;
    return true;
}

export function studioPhotoProps(
    photo: Pick<ProductPhoto, "image" | "fallbackImage" | "removeBackground" | "preserveForeground" | "backgroundSeeds">,
    source = photo.image,
    preserveOriginal = false,
) {
    return {
        crossOrigin: source.startsWith("https://") ? "anonymous" as const : undefined,
        "data-preparing-photo": true,
        onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
            const image = event.currentTarget;
            if (!preserveOriginal && preparePhoto(image, photo)) return;
            delete image.dataset.preparingPhoto;
            delete image.dataset.photoUnavailable;
        },
        onError: (event: SyntheticEvent<HTMLImageElement>) => {
            const image = event.currentTarget;
            const current = image.getAttribute("src");
            const alternate = current !== photo.image && current !== photo.fallbackImage
                ? photo.image : current !== photo.fallbackImage ? photo.fallbackImage : undefined;

            if (image.crossOrigin && !image.dataset.photoWithoutCors) {
                image.dataset.photoWithoutCors = "true";
                image.removeAttribute("crossorigin");
                if (alternate && !alternate.startsWith("https://")) {
                    delete image.dataset.photoWithoutCors;
                    image.src = alternate;
                } else if (current && !current.startsWith("data:")) {
                    image.src = current;
                }
                return;
            }
            if (alternate && !current?.startsWith("data:")) {
                if (!alternate.startsWith("https://")) delete image.dataset.photoWithoutCors;
                image.style.removeProperty("transform");
                image.src = alternate;
                return;
            }
            delete image.dataset.preparingPhoto;
            image.dataset.photoUnavailable = "true";
        },
    };
}
