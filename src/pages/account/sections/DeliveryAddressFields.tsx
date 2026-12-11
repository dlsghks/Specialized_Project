import { useId, useRef, useState } from "react";
import { PostcodeSearch } from "../../../components/forms/PostcodeSearch";

export function DeliveryAddressFields({ fields }: { fields?: Record<string, string> }) {
    const searchId = useId();
    const searchButton = useRef<HTMLButtonElement>(null);
    const detailInput = useRef<HTMLInputElement>(null);
    const [postcode, setPostcode] = useState(fields?.우편번호 ?? "");
    const [address, setAddress] = useState(fields?.주소 ?? "");
    const [open, setOpen] = useState(false);

    return <>
        <div className="my-account-dialog__address-search-row">
            <label>우편번호<input name="우편번호" inputMode="numeric" autoComplete="postal-code"
                maxLength={5} value={postcode} onChange={(event) => setPostcode(event.target.value)} /></label>
            <button ref={searchButton} className="my-account__button my-account__button--dark" type="button"
                aria-expanded={open} aria-controls={searchId} onClick={() => setOpen(!open)}>{open ? "검색 닫기" : "주소 검색"}</button>
        </div>
        <section id={searchId} hidden={!open} aria-label="주소 검색"
            onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                setOpen(false);
                searchButton.current?.focus();
            }}>
            {open && <PostcodeSearch className="my-account-dialog__address-search" onSelect={({ zonecode, address }) => {
                setPostcode(zonecode);
                setAddress(address);
                setOpen(false);
                detailInput.current?.focus();
            }} />}
        </section>
        <label>주소<input name="주소" autoComplete="address-line1" value={address}
            onChange={(event) => setAddress(event.target.value)} maxLength={120} required /></label>
        <label>상세 주소<input ref={detailInput} name="상세 주소" autoComplete="address-line2"
            defaultValue={fields?.["상세 주소"]} maxLength={120} /></label>
    </>;
}
