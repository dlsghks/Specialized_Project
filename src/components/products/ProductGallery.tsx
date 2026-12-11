import { CarouselArrow } from "../ui/CarouselArrow";
import { useRef, useState, type PointerEvent, type ReactNode, type CSSProperties, type SyntheticEvent } from "react";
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
};

export function ProductGallery({ name, subtitle, badge, category, actions, colorName, gallery }: ProductGalleryProps) {
    const [{ view, direction, previousView }, setGallery] = useState({
        view: 0, direction: 0, previousView: null as number | null,
    });
    const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
    const [studioMattes, setStudioMattes] = useState<Record<string, string>>({});
    const selected = gallery[view];
    const matte = selected && studioMattes[selected.image];
    const studioOriginal = Boolean(selected?.originalStudio || matte);
    const selectedProps = selected && studioPhotoProps(selected, selected.image, true);
    // Sample only the canvas background (no image processing or alpha manipulation).
    const inspectOriginalMatte = (event: SyntheticEvent<HTMLImageElement>) => {
        selectedProps?.onLoad(event);
        const img = event.currentTarget;
        if (!selected || !img.naturalWidth) return;
        try {
            const canvas = document.createElement("canvas"); canvas.width = 2; canvas.height = 2;
            const ctx = canvas.getContext("2d"); if (!ctx) return;
            const points = [[0, 0], [img.naturalWidth - 1, 0], [0, img.naturalHeight - 1], [img.naturalWidth - 1, img.naturalHeight - 1]];
            const samples = points.map(([x, y]) => {
                ctx.clearRect(0, 0, 2, 2); ctx.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
                return Array.from(ctx.getImageData(0, 0, 1, 1).data);
            });
            const [r, g, b] = samples[0];
            if (r >= 185 && Math.max(r,g,b) - Math.min(r,g,b) <= 20 &&
                samples.every(([rr,gg,bb,aa]) => aa > 250 && Math.max(Math.abs(rr-r),Math.abs(gg-g),Math.abs(bb-b)) < 12)) {
                setStudioMattes(previous => ({ ...previous, [selected.image]: `rgb(${r}, ${g}, ${b})` }));
            }
        } catch { /* Remote originals may not permit pixel access. Never alter them. */ }
    };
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

    return (
        <div className="product-detail__hero" data-original-studio={studioOriginal || undefined} style={matte ? { "--studio-matte": matte } as CSSProperties : undefined}>
            <section className="product-gallery" aria-label="상품 이미지">
                <header className="product-gallery__heading">
                    {badge && <div className="product-gallery__eyebrow">{category && <span>{category}</span>}<strong>{badge}</strong></div>}
                    <h1 id="product-name">{name}</h1>
                    <p>{subtitle}</p>
                </header>

                {actions && <div className="product-gallery__actions">{actions}</div>}

                {!selected && <p className="product-gallery__empty">등록된 상품 사진이 없어요.</p>}
                {selected && <>
                    <div className="product-gallery__image" data-swipe={hasMultipleViews} data-direction={direction}
                        onPointerDown={startSwipe} onPointerUp={finishSwipe}
                        onPointerCancel={() => { swipe.current = null; }}
                        onLostPointerCapture={(event) => {
                            if (swipe.current?.id === event.pointerId) swipe.current = null;
                        }}>
                        {outgoing && (
                            <div className="product-gallery__outgoing" key={outgoing.image + "-outgoing"} aria-hidden="true">
                                <img src={outgoing.image} {...studioPhotoProps(outgoing, outgoing.image, true)} alt="" width={1440} height={810} draggable={false}
                                    style={photoFramingStyle(outgoing.framing)} />
                            </div>
                        )}
                        <div className={outgoing ? "product-gallery__slide" : undefined}
                            onAnimationEnd={() => setGallery((current) =>
                                current.view === view ? { ...current, previousView: null } : current)}
                            key={selected.image}>
                            <img src={selected.image} {...selectedProps} onLoad={inspectOriginalMatte} alt={selectedPhotoName} width={1440} height={810} fetchPriority="high" draggable={false}
                                style={photoFramingStyle(selected.framing)} />
                            <span className="product-gallery__loading" role="status">사진을 불러오는 중이에요</span>
                        </div>
                    </div>

                    {hasMultipleViews && (
                        <>
                            <CarouselArrow direction="previous" className="product-gallery__previous" label="이전 이미지" onClick={() => moveGallery(-1)} />
                            <CarouselArrow direction="next" className="product-gallery__next" label="다음 이미지" onClick={() => moveGallery(1)} />
                            <div className="product-gallery__controls" role="group" aria-label="갤러리 사진 선택">
                                {gallery.map((photo, index) => (
                                    <button key={photo.image + index} type="button" aria-label={photo.label} aria-pressed={view === index} onClick={() => moveGallery(index - view)}>
                                        <img src={photo.thumbnail ?? photo.image} {...studioPhotoProps(photo, photo.thumbnail ?? photo.image, true)} alt="" loading="lazy" width={104} height={59} style={photoFramingStyle(photo.originalStudio ? undefined : photo.framing)} />
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </>}
            </section>


        </div>
    );
}
