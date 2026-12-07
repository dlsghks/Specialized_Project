import { studioPhotoProps } from "./removePhotoBackground";

export function ProductThumbnail({ src, alt = "" }: { src: string; alt?: string }) {
    const localPhoto = src.startsWith(import.meta.env.BASE_URL + "images/");
    return <img key={src} src={src} alt={alt} loading="lazy"
        {...(localPhoto ? studioPhotoProps({ image: src, removeBackground: true, preserveForeground: true }) : {})} />;
}
