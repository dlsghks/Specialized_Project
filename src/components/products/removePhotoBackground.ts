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

    // For delicate product graphics, only remove matte pixels connected to the outer border.
    let exterior: Uint8Array | undefined;
    if (preserveForeground) {
        exterior = new Uint8Array(width * height);
        const queue = new Uint32Array(width * height);
        let head = 0, tail = 0;
        const visit = (p: number) => {
            if (exterior![p]) return;
            const i = p * 4;
            if (Math.max(Math.abs(data[i] - matte[0]), Math.abs(data[i+1] - matte[1]), Math.abs(data[i+2] - matte[2])) >= opaqueDistance) return;
            exterior![p] = 1;
            queue[tail++] = p;
        };
        for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
        for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
        for (const [x, y] of backgroundSeeds) visit(Math.floor(y * height) * width + Math.floor(x * width));
        while (head < tail) {
            const p = queue[head++];
            if (p % width > 0) visit(p - 1);
            if (p % width < width - 1) visit(p + 1);
            if (p >= width) visit(p - width);
            if (p < width * (height - 1)) visit(p + width);
        }
    }

    for (let i = 0; i < data.length; i += 4) {
        if (exterior && !exterior[i / 4]) continue;
        const distance = Math.max(
            Math.abs(data[i] - matte[0]),
            Math.abs(data[i + 1] - matte[1]),
            Math.abs(data[i + 2] - matte[2]),
        );
        if (data[i + 3] !== 255 || distance >= opaqueDistance) continue;
        const alpha = Math.max(0, (distance - transparentDistance) / (opaqueDistance - transparentDistance));
        data[i + 3] = Math.round(alpha * 255);
        if (alpha === 0) continue;
        for (let channel = 0; channel < 3; channel += 1) {
            data[i + channel] = matte[channel] + (data[i + channel] - matte[channel]) / alpha;
        }
    }
    context.putImageData(frame, 0, 0);
    return canvas.toDataURL("image/webp", 0.94);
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
) {
    return {
        crossOrigin: source.startsWith("https://") ? "anonymous" as const : undefined,
        "data-preparing-photo": true,
        onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
            const image = event.currentTarget;
            if (preparePhoto(image, photo)) return;
            delete image.dataset.preparingPhoto;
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
                image.src = alternate;
                return;
            }
            delete image.dataset.preparingPhoto;
            image.dataset.photoUnavailable = "true";
        },
    };
}
