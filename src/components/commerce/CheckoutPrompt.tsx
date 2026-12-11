import type { RefObject } from "react";
import { AccountPrompt } from "../ui/AccountPrompt";
import type { CartItem } from "../../data/commerce";

export function CheckoutPrompt({ dialog, checkout, directItem, onGuest }: {
    dialog: RefObject<HTMLDialogElement | null>;
    checkout: { selectedIds: string[] } | { buyNowId: string };
    directItem?: CartItem;
    onGuest: () => void;
}) {
    return <AccountPrompt dialog={dialog} eyebrow="CHECKOUT" heading="로그인하고 주문하시겠어요?"
        description="로그인하면 마이페이지에서 주문 내역과 배송 상태를 확인할 수 있어요."
        note="회원가입 없이도 주문할 수 있어요."
        state={{ returnTo: "/checkout", returnState: checkout, resumeGuestOrder: !directItem, directItem }}
        onGuest={onGuest} />;
}
