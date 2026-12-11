import type { CartItem } from "./commerce";

export type AccountEntry = {
    id: string;
    title: string;
    date?: string;
    image?: string;
    productId?: string;
    details?: string;
    href?: string;
    status?: string;
    fields?: Record<string, string>;
    cartItem?: CartItem;
    configuration?: unknown;
};

export type AccountList = "recent" | "wishlist" | "bookings" | "gear" | "builds" | "finder" | "fitting" | "addresses" | "payments" | "profile" | "hidden-orders" | "inquiries" | "returns" | "cancels";
const eventName = "specialized-account-updated";

function key(uid: string, list: AccountList) {
    return `specialized-account:${uid}:${list}`;
}

export function readAccountList(uid: string, list: AccountList): AccountEntry[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(key(uid, list)) ?? "[]");
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

export function subscribeAccountActivity(onChange: () => void) {
    window.addEventListener(eventName, onChange);
    window.addEventListener("storage", onChange);
    return () => {
        window.removeEventListener(eventName, onChange);
        window.removeEventListener("storage", onChange);
    };
}

export function writeAccountList(uid: string, list: AccountList, entries: AccountEntry[]) {
    localStorage.setItem(key(uid, list), JSON.stringify(entries));
    window.dispatchEvent(new Event(eventName));
}

export function saveAccountEntry(uid: string, list: AccountList, entry: AccountEntry, limit = 50) {
    const items = readAccountList(uid, list).filter(({ id }) => id !== entry.id);
    writeAccountList(uid, list, [entry, ...items].slice(0, limit));
}

export async function getAccountUser() {
    const { auth } = await import("../firebase/firebase");
    await auth.authStateReady();
    return auth.currentUser;
}

export function clearAccountLists(uid: string) {
    const prefix = `specialized-account:${uid}:`;
    for (const storageKey of Object.keys(localStorage)) {
        if (storageKey.startsWith(prefix)) localStorage.removeItem(storageKey);
    }
}
