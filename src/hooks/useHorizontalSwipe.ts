import { useRef, type PointerEvent, type CSSProperties, type DragEvent } from "react";

/** Shared gesture handling for arrow-controlled image galleries. Native vertical scroll remains available. */
export function useHorizontalSwipe(move: (offset: number) => void, enabled = true) {
    const start = useRef<{ id: number; x: number; y: number } | null>(null);
    const clear = (event: PointerEvent<HTMLElement>) => {
        if (start.current?.id === event.pointerId) start.current = null;
    };
    return {
        "data-horizontal-swipe": enabled,
        style: enabled ? { touchAction: "pan-y pinch-zoom", cursor: "grab", userSelect: "none" } as CSSProperties : undefined,
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (!enabled || !event.isPrimary || event.button !== 0 ||
                (event.target instanceof Element && event.target.closest("a,button,input,textarea,select,[role=button]"))) return;
            start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
        },
        onPointerUp: (event: PointerEvent<HTMLElement>) => {
            const point = start.current;
            if (!point || point.id !== event.pointerId) return;
            start.current = null;
            const dx = event.clientX - point.x, dy = event.clientY - point.y;
            if (enabled && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) move(dx < 0 ? 1 : -1);
        },
        onPointerCancel: clear,
        onLostPointerCapture: clear,
        onDragStart: (event: DragEvent<HTMLElement>) => { if (enabled && event.target instanceof HTMLImageElement) event.preventDefault(); },
    };
}
