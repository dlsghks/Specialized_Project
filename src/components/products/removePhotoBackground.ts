// Local studio photos have a uniform light backdrop. Use its sampled color
// as a matte and leave the original foreground colors intact.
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
    const matte = [data[0], data[1], data[2]];
    if (Math.min(...matte) < 215 || Math.max(...matte) - Math.min(...matte) > 8) return;
    if (corners.some((offset) => data[offset + 3] !== 255 ||
        matte.some((value, channel) => Math.abs(data[offset + channel] - value) > 8))) return;

    for (let i = 0; i < data.length; i += 4) {
        const distance = Math.max(
            Math.abs(data[i] - matte[0]),
            Math.abs(data[i + 1] - matte[1]),
            Math.abs(data[i + 2] - matte[2]),
        );
        if (distance >= 30) continue;
        const alpha = Math.max(0, (distance - 5) / 25);
        data[i + 3] = Math.round(alpha * 255);
        if (alpha === 0) continue;
        for (let channel = 0; channel < 3; channel += 1) {
            data[i + channel] = matte[channel] + (data[i + channel] - matte[channel]) / alpha;
        }
    }
    context.putImageData(frame, 0, 0);
    return canvas.toDataURL("image/webp", 0.94);
}
