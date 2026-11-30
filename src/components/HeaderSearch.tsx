import { Search } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/components/HeaderSearch.scss";

const shortcuts = [
    { label: "전기 자전거", params: { group: "E-Bikes" } },
    { label: "로드 자전거", params: { category: "로드" } },
    { label: "산악 자전거", params: { category: "산악" } },
    { label: "시티 자전거", params: { category: "액티브" } },
] as const;

export function HeaderSearch({ icon }: { icon: string }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const navigate = useNavigate();
    const close = () => dialog.current?.close();

    const openResults = () => {
        close();
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };

    const search = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const term = query.trim();
        if (!term) return;
        openResults();
        navigate(`/products?${new URLSearchParams({ q: term })}`);
    };

    return (
        <>
            <button className="header-icon" type="button" aria-label="상품 찾아보기"
                aria-haspopup="dialog" aria-controls="site-search" aria-expanded={open} onClick={() => {
                    dialog.current?.showModal();
                    input.current?.focus();
                    setOpen(true);
                }}>
                <img src={icon} alt="" width={24} height={24} />
            </button>
            <dialog ref={dialog} className="site-search" id="site-search" aria-label="상품 검색" onClose={() => {
                setOpen(false);
                setQuery("");
            }} onClick={(event) => {
                if (event.target !== event.currentTarget) return;
                const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
                if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
            }}>
                <form className="site-search__form" role="search" onSubmit={search}>
                    <div className="site-search__field">
                        <button type="submit" aria-label="검색 실행"><Search size={20} aria-hidden="true" /></button>
                        <input ref={input} type="search" aria-label="상품 검색어" placeholder="자전거와 장비 찾기" value={query}
                            onChange={(event) => setQuery(event.target.value)} />
                    </div>
                    <button type="button" className="site-search__cancel" onClick={close}>취소</button>
                </form>
                <nav className="site-search__categories" aria-label="카테고리 바로가기">
                    <h2>카테고리 더 보기</h2>
                    <ul>
                        {shortcuts.map(({ label, params }) => (
                            <li key={label}><Link to={`/products?${new URLSearchParams(Object.entries(params))}`} onClick={openResults}>{label}</Link></li>
                        ))}
                    </ul>
                </nav>
            </dialog>
        </>
    );
}
