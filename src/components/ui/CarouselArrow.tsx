import { ChevronLeft, ChevronRight, type LucideProps } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

type ArrowProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "type" | "aria-label"> & {
    direction: "previous" | "next";
    label: string;
    icon?: Pick<LucideProps, "size" | "strokeWidth" | "absoluteStrokeWidth">;
};

export function CarouselArrow({ direction, label, icon, ...props }: ArrowProps) {
    const Chevron = direction === "previous" ? ChevronLeft : ChevronRight;
    return <button {...props} type="button" aria-label={label}><Chevron {...icon} aria-hidden="true" /></button>;
}
