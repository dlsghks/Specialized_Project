import { useEffect, useId, useRef, useState } from "react";

type PostcodeResult = { zonecode: string; address: string };
type PostcodeConstructor = new (options: {
    width: string;
    height: string;
    oncomplete: (result: PostcodeResult) => void;
}) => { embed: (container: HTMLElement) => void };

const sdkUrl = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
let postcodeLoader: Promise<PostcodeConstructor> | undefined;

function postcodeConstructor() {
    return (window as Window & { kakao?: { Postcode?: PostcodeConstructor } }).kakao?.Postcode;
}

function loadPostcode() {
    const available = postcodeConstructor();
    if (available) return Promise.resolve(available);

    postcodeLoader ??= new Promise<PostcodeConstructor>((resolve, reject) => {
        const script = document.createElement("script");
        const fail = () => {
            window.clearTimeout(timeout);
            script.remove();
            postcodeLoader = undefined;
            reject(new Error("Postcode SDK unavailable"));
        };
        const timeout = window.setTimeout(fail, 10000);
        script.src = sdkUrl;
        script.onload = () => {
            const Postcode = postcodeConstructor();
            if (!Postcode) { fail(); return; }
            window.clearTimeout(timeout);
            resolve(Postcode);
        };
        script.onerror = fail;
        document.head.append(script);
    });
    return postcodeLoader;
}

export function DeliveryAddressFields({ fields }: { fields?: Record<string, string> }) {
    const searchId = useId();
    const container = useRef<HTMLDivElement>(null);
    const searchButton = useRef<HTMLButtonElement>(null);
    const detailInput = useRef<HTMLInputElement>(null);
    const [postcode, setPostcode] = useState(fields?.우편번호 ?? "");
    const [address, setAddress] = useState(fields?.주소 ?? "");
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

    useEffect(() => {
        const target = container.current;
        if (!open || !target) return;
        let active = true;
        void loadPostcode().then((Postcode) => {
            if (!active) return;
            new Postcode({
                width: "100%",
                height: "100%",
                oncomplete: ({ zonecode, address }) => {
                    if (!active) return;
                    setPostcode(zonecode);
                    setAddress(address);
                    setOpen(false);
                    detailInput.current?.focus();
                },
            }).embed(target);
            setStatus("ready");
        }).catch(() => { if (active) setStatus("error"); });
        return () => {
            active = false;
            target.replaceChildren();
        };
    }, [open]);

    return <>
        <div className="my-account-dialog__address-search-row">
            <label>우편번호<input name="우편번호" inputMode="numeric" autoComplete="postal-code"
                maxLength={5} value={postcode} onChange={(event) => setPostcode(event.target.value)} /></label>
            <button ref={searchButton} className="my-account__button my-account__button--dark" type="button"
                aria-expanded={open} aria-controls={searchId} onClick={() => {
                    if (!open) setStatus("loading");
                    setOpen(!open);
                }}>{open ? "검색 닫기" : "주소 검색"}</button>
        </div>
        <section id={searchId} hidden={!open} aria-label="주소 검색"
            onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                setOpen(false);
                searchButton.current?.focus();
            }}>
            {status === "loading" && <p role="status">주소 검색을 불러오는 중이에요.</p>}
            {status === "error" && <p role="alert">주소 검색을 불러오지 못했어요. 검색을 다시 열거나 주소를 직접 입력해 주세요.</p>}
            <div className="my-account-dialog__address-search" ref={container} hidden={status === "error"} />
        </section>
        <label>주소<input name="주소" autoComplete="address-line1" value={address}
            onChange={(event) => setAddress(event.target.value)} maxLength={120} required /></label>
        <label>상세 주소<input ref={detailInput} name="상세 주소" autoComplete="address-line2"
            defaultValue={fields?.["상세 주소"]} maxLength={120} /></label>
    </>;
}
