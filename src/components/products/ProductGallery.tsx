import { CarouselArrow } from "../ui/CarouselArrow";
import { useHorizontalSwipe } from "../../hooks/useHorizontalSwipe";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { photoFramingStyle } from "../../data/photoFraming";
import { studioPhotoProps } from "./removePhotoBackground";
import type { ProductPhoto } from "../../data/productTypes";

type ProductGalleryProps = {
    name: string;
    subtitle: string;
    badge?: string;
    category?: string;
    actions?: ReactNode;
    colorName?: string;
    gallery: readonly ProductPhoto[];
    preserveStudioBackdrop?: boolean;
};

export function ProductGallery({ name, subtitle, badge, category, actions, colorName, gallery, preserveStudioBackdrop }: ProductGalleryProps) {
    const [{ view, direction, previousView }, setGallery] = useState({
        view: 0, direction: 0, previousView: null as number | null,
    });
    const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
    const zoom = useRef<HTMLDialogElement>(null);
    const selected = gallery[view];
    const outgoing = previousView === null ? undefined : gallery[previousView];
    const hasMultipleViews = gallery.length > 1;
    const selectedPhotoName = [name, colorName, selected?.label].filter(Boolean).join(" · ");

    const moveGallery = (offset: number) => {
        if (!offset || !hasMultipleViews) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setGallery({
            previousView: reducedMotion ? null : view,
            view: (view + offset + gallery.length) % gallery.length,
            direction: Math.sign(offset),
        });
    };

    const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
        if (!hasMultipleViews || !event.isPrimary || event.button !== 0) return;
        swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const finishSwipe = (event: PointerEvent<HTMLDivElement>) => {
        const start = swipe.current;
        if (!start || start.id !== event.pointerId) return;
        swipe.current = null;
        const x = event.clientX - start.x;
        const y = event.clientY - start.y;
        if (Math.abs(x) >= 40 && Math.abs(x) > Math.abs(y)) moveGallery(x < 0 ? 1 : -1);
    };

    const zoomSwipe = useHorizontalSwipe(offset => { void moveGallery(offset); }, hasMultipleViews);

    return (
        <div className="product-detail__hero">
            <section className="product-gallery" aria-label="상품 이미지">
                <header className="product-gallery__heading">
                    {badge && <div className="product-gallery__eyebrow">{category && <span>{category}</span>}<strong>{badge}</strong></div>}
                    <h1 id="product-name">{name}</h1>
                    <p>{subtitle}</p>
                </header>

                {actions && <div className="product-gallery__actions">{actions}</div>}

                {!selected && <p className="product-gallery__empty">등록된 상품 사진이 없어요.</p>}
                {selected && <>
                    <div className="product-gallery__image" data-studio-backdrop={preserveStudioBackdrop} data-swipe={hasMultipleViews} data-direction={direction}
                        onPointerDown={startSwipe} onPointerUp={finishSwipe}
                        onPointerCancel={() => { swipe.current = null; }}
                        onLostPointerCapture={(event) => {
                            if (swipe.current?.id === event.pointerId) swipe.current = null;
                        }}>
                        {outgoing && (
                            <div className="product-gallery__outgoing" key={outgoing.image + "-outgoing"} aria-hidden="true">
                                <img src={outgoing.image} {...studioPhotoProps(outgoing, outgoing.image, preserveStudioBackdrop)} alt="" width={1440} height={810} draggable={false}
                                    style={photoFramingStyle(outgoing.framing)} />
                            </div>
                        )}
                        <div className={outgoing ? "product-gallery__slide" : undefined}
                            onAnimationEnd={() => setGallery((current) =>
                                current.view === view ? { ...current, previousView: null } : current)}
                            key={selected.image}>
                            <img src={selected.image} {...studioPhotoProps(selected, selected.image, preserveStudioBackdrop)} alt={selectedPhotoName} width={1440} height={810} fetchPriority="high" draggable={false}
                                style={photoFramingStyle(selected.framing)} />
                            <span className="product-gallery__loading" role="status">사진을 불러오는 중이에요</span>
                        </div>
                    </div>

                    <button className="product-gallery__zoom" type="button" aria-label="이미지 확대" onClick={() => zoom.current?.showModal()}>
                        <Search size={20} aria-hidden="true" />
                    </button>
                    {hasMultipleViews && (
                        <>
                            <CarouselArrow direction="previous" className="product-gallery__previous" label="이전 이미지" onClick={() => moveGallery(-1)} />
                            <CarouselArrow direction="next" className="product-gallery__next" label="다음 이미지" onClick={() => moveGallery(1)} />
                            <div className="product-gallery__controls" role="group" aria-label="갤러리 사진 선택">
                                {gallery.map((photo, index) => (
                                    <button key={photo.image + index} type="button" aria-label={photo.label} aria-pressed={view === index} onClick={() => moveGallery(index - view)}>
                                        <img src={photo.thumbnail ?? photo.image} {...studioPhotoProps(photo, photo.thumbnail ?? photo.image, preserveStudioBackdrop)} alt="" loading="lazy" width={104} height={59} style={photoFramingStyle(photo.framing)} />
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </>}
            </section>

            {selected && <dialog className="product-detail__dialog" ref={zoom} aria-label="확대 이미지">
                <form method="dialog"><button aria-label="확대 이미지 닫기"><X size={22} aria-hidden="true" /></button></form>
                <div className="product-detail__dialog-photo" data-studio-backdrop={preserveStudioBackdrop} {...zoomSwipe}>
                    <img draggable={false} loading="lazy" key={selected.image} src={selected.image} {...studioPhotoProps(selected, selected.image, preserveStudioBackdrop)} alt={selectedPhotoName} width={1440} height={810} style={photoFramingStyle(selected.framing)} />
                </div>
            </dialog>}
        </div>
    );
}
