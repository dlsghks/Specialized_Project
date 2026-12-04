import { ArrowRight, Search, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatProductPrice } from "../data/products";
import { findProducts, popularSearches } from "../data/productSearch";
import "../styles/components/HeaderSearch.scss";

const historyKey = "specialized:product-search-history";
const historyLimit = 8;

function readHistory(): string[] {
    try {
        const history: unknown = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
        return Array.isArray(history) ? history.filter((item): item is string => typeof item === "string").slice(0, historyLimit) : [];
    } catch {
        return [];
    }
}

export function HeaderSearch({ icon }: { icon: string }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [history, setHistory] = useState(readHistory);
    const navigate = useNavigate();
    const close = () => dialog.current?.close();
    const term = query.trim();
    const result = term ? findProducts(term) : null;
    const suggestions = result ? [...new Set([
        ...(result.correction ? [result.correction] : []),
        ...result.products.map(({ name }) => name),
    ])].slice(0, 5) : [];

    function updateHistory(values: string[]) {
        setHistory(values);
        try { localStorage.setItem(historyKey, JSON.stringify(values)); } catch { /* Storage may be unavailable. */ }
    }

    function record(value: string) {
        updateHistory([value, ...history.filter((entry) => entry.toLowerCase() !== value.toLowerCase())].slice(0, historyLimit));
    }

    function openResults(value: string) {
        if (!value) return;
        record(value);
        close();
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        navigate(`/products?${new URLSearchParams({ q: value })}`);
    }

    function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        openResults(term);
    }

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
                const { top, bottom } = event.currentTarget.getBoundingClientRect();
                if (event.clientY < top || event.clientY > bottom) close();
            }}>
                <div className="site-search__bar">
                    <Link to="/" onClick={close}><img src="/images/specialized-logo.svg" alt="스페셜라이즈드 홈" /></Link>
                    <button type="button" aria-label="검색 닫기" onClick={close}><X size={24} aria-hidden="true" /></button>
                </div>
                <div className="site-search__body">
                    <form className="site-search__form" role="search" onSubmit={search}>
                        <div className="site-search__field">
                            <button type="submit" aria-label="검색 실행"><Search size={24} aria-hidden="true" /></button>
                            <input ref={input} type="search" aria-label="상품 검색어" placeholder="자전거, 장비, 모델명으로 찾기 (예: Tarmac, 헬멧)"
                                value={query} autoComplete="off" maxLength={120} onChange={(event) => setQuery(event.target.value)} />
                            {query && <button type="button" aria-label="검색어 지우기" onClick={() => {
                                setQuery("");
                                input.current?.focus();
                            }}><X size={18} aria-hidden="true" /></button>}
                        </div>
                    </form>
                    {!result ? <div className="site-search__keywords">
                        {history.length > 0 && <section aria-labelledby="search-recent">
                            <div className="site-search__section-heading">
                                <h2 id="search-recent">최근 검색어</h2>
                                <button className="site-search__clear-history" type="button" onClick={() => {
                                    updateHistory([]);
                                    input.current?.focus();
                                }}>전체 삭제</button>
                            </div>
                            <ul className="site-search__chips">
                                {history.map((value) => <li key={value} className="site-search__recent">
                                    <button type="button" onClick={() => openResults(value)}>{value}</button>
                                    <button type="button" aria-label={`${value} 검색 기록 삭제`} onClick={() => {
                                        updateHistory(history.filter((entry) => entry !== value));
                                        input.current?.focus();
                                    }}><X size={13} aria-hidden="true" /></button>
                                </li>)}
                            </ul>
                        </section>}
                        <section aria-labelledby="search-popular">
                            <h2 id="search-popular">인기 검색어</h2>
                            <ul className="site-search__chips">
                                {popularSearches.map((value) => <li key={value}>
                                    <button type="button" onClick={() => openResults(value)}>{value}</button>
                                </li>)}
                            </ul>
                        </section>
                    </div> : <div className="site-search__matches">
                        {suggestions.length > 0 && <section className="site-search__suggestions" aria-labelledby="search-suggest">
                            <h2 id="search-suggest">추천 검색어</h2>
                            <ul>{suggestions.map((value) => <li key={value}><button type="button" onClick={() => openResults(value)}>{value}</button></li>)}</ul>
                        </section>}
                        <section className="site-search__preview" aria-labelledby="search-preview">
                            {result.correction && <p className="site-search__correction">‘{term}’ 대신 ‘{result.correction}’ 검색 결과를 보여드려요.</p>}
                            <div className="site-search__section-heading">
                                <h2 id="search-preview" role="status">상품 {result.products.length}개</h2>
                                <button className="site-search__all" type="button" onClick={() => openResults(term)}>전체 결과 보기 <ArrowRight size={16} aria-hidden="true" /></button>
                            </div>
                            {result.products.length === 0 ? <p>검색어와 일치하는 상품이 없어요.</p> :
                                <ul className="site-search__products">{result.products.slice(0, 4).map((product) => (
                                    <li key={product.id}>
                                        <Link to={`/products/${product.id}`} onClick={() => { record(term); close(); }}>
                                            <div className="site-search__photo">{product.image && <img src={product.image} alt="" />}</div>
                                            <div className="site-search__product-copy">
                                                <strong>{product.name}</strong>
                                                <small>{product.category}</small>
                                                <div className="site-search__price"><small>판매가</small><b>{formatProductPrice(product.price, product.page?.priceFrom)}</b>
                                                    {product.listPrice && <del>{formatProductPrice(product.listPrice)}</del>}
                                                </div>
                                            </div>
                                        </Link>
                                    </li>
                                ))}</ul>}
                        </section>
                    </div>}
                </div>
            </dialog>
        </>
    );
}
