import { phoneDigits } from "../../utils/contactPhone";

const prefix = "specialized-guest-lookup-v1:";
const encoder = new TextEncoder();
const bytes = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value));

// Keep the phone number and readable order tokens out of persistent storage.
// Each browser has its own salt. No public collection of phone numbers is queried.
async function lookupKey(phone: string, create: boolean) {
    const saltKey = prefix + "salt";
    let salt = localStorage.getItem(saltKey);
    if (!salt) {
        if (!create) return null;
        salt = encode(crypto.getRandomValues(new Uint8Array(16)));
        localStorage.setItem(saltKey, salt);
    }
    const input = await crypto.subtle.importKey("raw", encoder.encode(phoneDigits(phone)), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(salt), iterations: 600000 }, input, 384);
    const key = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]);
    return { key, index: prefix + encode(new Uint8Array(bits, 32)) };
}

type Reference = { id: string; date: string };
type Lookup = NonNullable<Awaited<ReturnType<typeof lookupKey>>>;

async function readReferences({ key, index }: Lookup): Promise<Reference[]> {
    const stored = localStorage.getItem(index);
    if (!stored) return [];
    const data = bytes(stored);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, key, data.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
}

export async function rememberGuestOrder(phone: string, { id, date }: Reference) {
    const lookup = await lookupKey(phone, true);
    if (!lookup) return;
    const previous = await readReferences(lookup);
    const entries = [{ id, date }, ...previous.filter(entry => entry.id !== id)];
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, lookup.key, encoder.encode(JSON.stringify(entries)));
    const data = new Uint8Array(iv.length + cipher.byteLength);
    data.set(iv);
    data.set(new Uint8Array(cipher), iv.length);
    localStorage.setItem(lookup.index, encode(data));
}

export async function guestOrdersForPhone(phone: string) {
    const lookup = await lookupKey(phone, false);
    return lookup ? readReferences(lookup) : [];
}
