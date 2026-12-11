import { useEffect, useRef, useState } from "react";

// 카카오(다음) 우편번호 서비스: 키 없이 쓰는 주소 검색 화면을 원하는 자리에 붙인다
export type PostcodeResult = { zonecode: string; address: string };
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

// 화면에 붙어 있는 동안 검색 창을 보여 주고, 주소를 고르면 onSelect로 우편번호와 주소를 넘긴다
export function PostcodeSearch({ className, onSelect }: { className?: string; onSelect: (result: PostcodeResult) => void }) {
    const container = useRef<HTMLDivElement>(null);
    const select = useRef(onSelect);
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

    useEffect(() => { select.current = onSelect; }, [onSelect]);

    useEffect(() => {
        const target = container.current;
        if (!target) return;
        let active = true;
        void loadPostcode().then((Postcode) => {
            if (!active) return;
            new Postcode({
                width: "100%",
                height: "100%",
                oncomplete: (result) => { if (active) select.current(result); },
            }).embed(target);
            setStatus("ready");
        }).catch(() => { if (active) setStatus("error"); });
        return () => {
            active = false;
            target.replaceChildren();
        };
    }, []);

    return <>
        {status === "loading" && <p role="status">주소 검색을 불러오는 중이에요.</p>}
        {status === "error" && <p role="alert">주소 검색을 불러오지 못했어요. 검색을 다시 열거나 주소를 직접 입력해 주세요.</p>}
        <div className={className} ref={container} hidden={status === "error"} />
    </>;
}
