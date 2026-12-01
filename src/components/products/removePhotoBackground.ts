import type { SyntheticEvent } from "react";
import type { ProductPhoto } from "../../data/productTypes";

// Sample the studio backdrop and unblend the antialiased foreground edges.
export function removePhotoBackground(image: HTMLImageElement): string | undefined {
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
    if ((!light && !dark) || Math.max(...matte) - Math.min(...matte) > 10 ||
        variation > (light ? 16 : 4)) return;

    const transparentDistance = dark ? 4 : variation > 8 ? 24 : 5;
    const opaqueDistance = dark ? 11 : variation > 8 ? 64 : 30;

    for (let i = 0; i < data.length; i += 4) {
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

export function studioPhotoProps(photo: Pick<ProductPhoto, "image" | "fallbackImage" | "removeBackground">) {
    return {
        crossOrigin: photo.removeBackground && photo.image.startsWith("https://") ? "anonymous" as const : undefined,
        "data-preparing-photo": photo.removeBackground || undefined,
        onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
            const image = event.currentTarget;
            if (!image.src.startsWith("data:") && image.dataset.preparingPhoto === "true") {
                const transparent = removePhotoBackground(image);
                if (transparent) {
                    image.src = transparent;
                    return;
                }
            }
            delete image.dataset.preparingPhoto;
        },
        onError: (event: SyntheticEvent<HTMLImageElement>) => {
            const image = event.currentTarget;
            if (!photo.fallbackImage || image.getAttribute("src") === photo.fallbackImage) {
                delete image.dataset.preparingPhoto;
                return;
            }
            image.dataset.preparingPhoto = "true";
            image.src = photo.fallbackImage;
        },
    };
}
