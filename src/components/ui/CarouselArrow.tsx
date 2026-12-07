import { ChevronLeft, ChevronRight, type LucideProps } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type ArrowProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "type" | "aria-label"> & {
    direction: "previous" | "next";
    label: string;
    indicator?: ReactNode;
    icon?: Pick<LucideProps, "size" | "strokeWidth" | "absoluteStrokeWidth">;
};

export function CarouselArrow({ direction, label, icon, indicator, ...props }: ArrowProps) {
    const Chevron = direction === "previous" ? ChevronLeft : ChevronRight;
    return <button {...props} type="button" aria-label={label}>{indicator ?? <Chevron {...icon} aria-hidden="true" />}</button>;
}
