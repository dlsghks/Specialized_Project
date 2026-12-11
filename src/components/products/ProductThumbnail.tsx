import { studioPhotoProps } from "./removePhotoBackground";

export function ProductThumbnail({ src, alt = "" }: { src: string; alt?: string }) {
    const localPhoto = src.startsWith(import.meta.env.BASE_URL + "images/");
    const studioPhoto = localPhoto || src.startsWith("https://resources.specialized.com/");
    return <img key={src} src={src} alt={alt} loading="lazy"
        {...(studioPhoto ? studioPhotoProps({ image: src, removeBackground: localPhoto, preserveForeground: true }) : {})} />;
}
