import { Pagination } from "../../components/ui/Pagination";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "../../components/products/ProductCard";
import { ProductThumbnail } from "../../components/products/ProductThumbnail";
import { bikes, equipment, formatProductPrice, products as allProducts, saleProducts } from "../../data/products";
import { saleEquipmentDisciplines } from "../../data/saleListings";
import { findProducts } from "../../data/productSearch";
import type { Product } from "../../data/productTypes";
import { customizeParts, partSteps } from "../../data/customize/customizeParts";
import "../../styles/pages/catalog/Products.scss";

const toolbarAsset = (file: string) => `${import.meta.env.BASE_URL}images/catalog-toolbar/${file}`;
const sorts = ["추천순", "인기순", "가격 낮은 순", "가격 높은 순", "최신순"] as const;
type Sort = typeof sorts[number];
const searchPageSize = 12;
const catalogPageSize = 16;
const comparisonLimit = 3;

const filterGroups = [
    { label: "그룹", options: ["자전거", "E-Bikes", "프레임셋"] },
    { label: "모델", options: ["Aethos", "Allez", "Crux", "Diverge", "Tarmac", "Roubaix", "Rockhopper", "Stumpjumper", "Jett", "Sirrus", "Hotwalk", "Turbo Vado"], limit: 5 },
    { label: "자전거 연식", options: ["S-Works", "S-Level", "Pro", "Expert", "Elite", "Comp", "Sport"], limit: 5 },
    { label: "사이즈", options: ["XS", "S", "M", "L", "XL", "44", "49", "52", "54", "56", "58", "61"], limit: 10, style: "size" },
    { label: "컬러", options: ["검은색", "파란색", "갈색", "녹색", "회색", "주황색", "보라", "빨간색", "하얀색", "노란색", "중립적"], style: "color" },
    { label: "소재", options: ["카본", "알루미늄"] },
    { label: "구동계", options: ["스램", "시마노", "마이크로시프트"], key: "브랜드" },
    { label: "가격", options: ["₩200,000–499,999", "₩500,000–999,999", "₩1,000,000–2,499,999", "₩2,500,000–4,999,999", "₩5,000,000–9,999,999", "₩10,000,000 이상"], limit: 5 },
];

const catalogTitles: Record<string, string> = {
    로드: "ROAD BIKES", 산악: "MOUNTAIN BIKES", 그래블: "GRAVEL BIKES", 액티브: "ACTIVE BIKES", 아동용: "KIDS’ BIKES",
};
const swatches = ["#222", "#28558c", "#795747", "#46604e", "#808080", "#d47642", "#705580", "#a80000", "#fff", "#dbb647", "#d4d4d4"];
const priceLimits = [499999, 999999, 2499999, 4999999, 9999999, Infinity];
const categoryDetails: Record<string, string> = { 로드: "로드 레이스 · 로드 엔듀런스", 산악: "트레일", 그래블: "그래블 레이스" };

function filterValues(product: Product, key: string): readonly string[] {
    if (key === "그룹" && product.group) return [product.group];
    if (key === "모델" && product.model) return [product.model];
    if (key === "자전거 연식" && product.grade) return [product.grade];
    return product.filters?.[key] ?? (key === "사이즈" ? product.page?.sizes?.map(({ value }) => String(value)) ?? [] : []);
}

function matchesFilter(product: Product, key: string, option: string) {
    if (key === "카테고리") return product.category === option;
    if (key === "그룹") return option === (product.group ?? (product.name.includes("프레임셋") ? "프레임셋" : product.name.startsWith("Turbo") ? "E-Bikes" : "자전거"));
    if (key === "모델") return product.model ? product.model === option : product.name.includes(option);
    if (key === "자전거 연식") return product.grade ? product.grade === option : product.name.split(" ").includes(option);
    if (key === "가격") {
        const index = filterGroups.find((group) => group.label === "가격")!.options.indexOf(option);
        return product.price !== null && product.price > (priceLimits[index - 1] ?? 199999) && product.price <= priceLimits[index];
    }
    return filterValues(product, key).includes(option);
}

const equipmentDisciplines = {
    road: { label: "로드 장비", parts: customizeParts["tarmac-sl9"] },
    mountain: { label: "산악용 장비", parts: customizeParts["demo-11"] },
    gravel: { label: "그래블 장비", parts: customizeParts["crux-5"] },
    city: { label: "시티 자전거 장비", parts: null },
} as const;
type EquipmentDiscipline = keyof typeof equipmentDisciplines;

export const Products = () => {
    const [params] = useSearchParams();
    const type = params.get("type");
    const isEquipment = type === "equipment";
    const isSale = type === "sale";
    const query = params.get("q")?.trim() ?? "";
    const category = params.get("category");
    const group = params.get("group");
    const model = params.get("model");
    const disciplineParam = params.get("discipline");
    const discipline = disciplineParam && Object.hasOwn(equipmentDisciplines, disciplineParam)
        ? disciplineParam as EquipmentDiscipline : null;
    return <Catalog key={JSON.stringify([type, query, category, group, model, discipline])}
        isEquipment={isEquipment} isSale={isSale} query={query} category={category} group={group} model={model} discipline={discipline} />;
};

function Catalog({ isEquipment, isSale, query, category, group, model, discipline }: {
    isEquipment: boolean;
    isSale: boolean;
    query: string;
    category: string | null;
    group: string | null;
    model: string | null;
    discipline: EquipmentDiscipline | null;
}) {
    const equipmentDiscipline = isEquipment && discipline ? equipmentDisciplines[discipline] : null;
    const disciplineParts = equipmentDiscipline?.parts;
    const partIds = disciplineParts && new Set(partSteps.flatMap(({ key }) => disciplineParts[key].map(({ id }) => id)));
    const availableEquipment = equipmentDiscipline && discipline ? equipment.filter((product) => {
        const saleDisciplines = saleEquipmentDisciplines[product.id];
        if (saleDisciplines) return saleDisciplines.includes(discipline);
        return partIds ? partIds.has(product.id) : product.category === "헬멧" || product.id === "romin-evo-mimic";
    }) : equipment;
    const products = isSale ? saleProducts : isEquipment ? availableEquipment : query ? allProducts : bikes;
    const title = isSale ? "특별혜택" : query ? "상품 검색 결과" : isEquipment ? equipmentDiscipline?.label ?? "장비" : category === "액티브" ? "시티 자전거" : model ? `${model} 시리즈` : category ? `${category} 자전거` : group === "E-Bikes" ? "전기 자전거" : "자전거";
    const listDesign = !query;
    const pageSize = listDesign ? catalogPageSize : searchPageSize;
    const displayTitle = isSale ? "SPECIAL OFFERS" : isEquipment ? "EQUIPMENT" : model ?? (category ? catalogTitles[category] ?? title : group === "E-Bikes" ? "E-BIKES" : "BIKES");
    const prices = [...new Set(products.flatMap(({ price }) => price === null ? [] : [price]))].sort((a, b) => a - b);
    const lastPrice = prices.length - 1;
    const [priceRange, setPriceRange] = useState<[number, number]>([0, lastPrice]);
    const priceActive = priceRange[0] !== 0 || priceRange[1] !== lastPrice;
    const search = query ? findProducts(query, products) : null;
    const [filterOpen, setFilterOpen] = useState(false);
    const [sort, setSort] = useState<Sort>("추천순");
    const [sortOpen, setSortOpen] = useState(false);
    const [filters, setFilters] = useState<Record<string, string[]>>({
        ...(category ? { 카테고리: [category] } : {}),
        ...(group ? { 그룹: [group] } : {}),
        ...(model ? { 모델: [model] } : {}),
    });
    const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [comparison, setComparison] = useState<string[]>([]);
    const [comparisonCollapsed, setComparisonCollapsed] = useState(false);
    const comparisonDialog = useRef<HTMLDialogElement>(null);
    const comparedProducts = comparison.flatMap((id) => products.filter((product) => product.id === id));
    const removeComparison = (id: string) => {
        setComparison((current) => current.filter((entry) => entry !== id));
    };
    const toggleComparison = (id: string, checked: boolean) => {
        if (!checked) {
            removeComparison(id);
            return;
        }
        setComparison((current) => current.length < comparisonLimit ? [...current, id] : current);
        setComparisonCollapsed(false);
    };
    const categoryOptions = [...new Set(products.map(({ category }) => category))];
    const selectedFilters = Object.entries(filters).flatMap(([key, values]) => values.map((value) => ({ key, value })));
    const inPriceRange = (product: Product) => !priceActive || (
        product.price !== null && product.price >= prices[priceRange[0]] && product.price <= prices[priceRange[1]]
    );
    const filtered = (search?.products ?? products).filter((product) => inPriceRange(product) && Object.entries(filters).every(
        ([key, options]) => options.length === 0 || options.some((option) => matchesFilter(product, key, option)),
    ));
    const toggleFilter = (key: string, option: string) => {
        setFilters((current) => {
            const options = current[key] ?? [];
            return { ...current, [key]: options.includes(option) ? options.filter((value) => value !== option) : [...options, option] };
        });
        setPage(1);
    };

    function updatePrice(range: [number, number]) {
        setPriceRange(range);
        setPage(1);
    }

    const priceFilter = lastPrice > 0 && <details open>
        <summary>가격</summary>
        <div className="catalog__price-values" aria-hidden="true">
            <span>{formatProductPrice(prices[priceRange[0]])}</span>
            <span>{formatProductPrice(prices[priceRange[1]])}</span>
        </div>
        <div className="catalog__price-range">
            <input type="range" min={0} max={lastPrice} value={priceRange[0]} aria-label="최저 가격"
                aria-valuetext={formatProductPrice(prices[priceRange[0]])}
                onChange={(event) => updatePrice([Math.min(event.target.valueAsNumber, priceRange[1] - 1), priceRange[1]])} />
            <input type="range" min={0} max={lastPrice} value={priceRange[1]} aria-label="최고 가격"
                aria-valuetext={formatProductPrice(prices[priceRange[1]])}
                onChange={(event) => updatePrice([priceRange[0], Math.max(event.target.valueAsNumber, priceRange[0] + 1)])} />
        </div>
    </details>;

    const renderOptions = (key: string, options: string[], style?: string) => (
        <div className={`catalog__filter-options${style ? ` catalog__filter-options--${style}` : ""}`}>
            {options.map((option, index) => {
                const selected = filters[key]?.includes(option) ?? false;
                if (style) return (
                    <button key={option} type="button" aria-pressed={selected} onClick={() => toggleFilter(key, option)}>
                        {style === "color" && <span className="catalog__swatch" style={{ backgroundColor: swatches[index] }} />}
                        {option}
                    </button>
                );
                const count = products.filter((product) => matchesFilter(product, key, option)).length;
                return (
                    <label key={option}>
                        <input type="checkbox" checked={selected} onChange={() => toggleFilter(key, option)} />
                        <span>{option}{key !== "구성" && ` (${count})`}
                            {key === "카테고리" && categoryDetails[option] && <small>{categoryDetails[option]}</small>}
                        </span>
                    </label>
                );
            })}
        </div>
    );
    const sorted = [...filtered];
    if (sort === "가격 낮은 순" || sort === "가격 높은 순") {
        const direction = sort === "가격 낮은 순" ? 1 : -1;
        sorted.sort((a, b) => {
            if (a.price === b.price) return 0;
            if (a.price === null) return 1;
            if (b.price === null) return -1;
            return (a.price - b.price) * direction;
        });
    }
    if (sort === "최신순") sorted.reverse();
    if (sort === "인기순") sorted.sort((a, b) => (products.indexOf(a) + 3) % products.length - (products.indexOf(b) + 3) % products.length);
    const pages = Math.ceil(sorted.length / pageSize);

    return (
        <section className="catalog" data-search={Boolean(query)} data-comparing={comparison.length > 0 && !comparisonCollapsed} aria-labelledby="catalog-title">
            <header className="catalog__heading">
                <Breadcrumbs className="catalog__breadcrumb" items={listDesign && (category || model) ? [
                    { label: isEquipment ? "장비" : "자전거", to: isEquipment ? "/products?type=equipment" : "/products" },
                    { label: category ?? model ?? title },
                ] : [{ label: title }]} />
                <h1 id="catalog-title">{listDesign ? displayTitle : <>{title} <small>({filtered.length})</small></>}</h1>
                {search?.correction && <p className="catalog__search-correction">‘{query}’ 대신 ‘{search.correction}’ 검색 결과를 보여드려요.</p>}
                {isSale && <p>공식몰 11월 30일 기준. 최신 가격과 재고는 공식몰에서 확인할 수 있습니다.</p>}
                <p>{query ? `“${query}” 검색 결과입니다.` : isSale ? "할인 중인 자전거, 부품과 라이딩 장비를 둘러보세요." : isEquipment ? "라이딩에 필요한 장비를 둘러보세요." : title}</p>
            </header>
            <div className="catalog__toolbar">
                <button type="button" className="catalog__filter-toggle" aria-expanded={filterOpen} aria-controls="catalog-filters"
                    aria-label={filterOpen ? "필터 닫기" : "필터 열기"} onClick={() => setFilterOpen(!filterOpen)}>
                    <span>{listDesign
                        ? <img src={toolbarAsset("filter.svg")} alt="" />
                        : <SlidersHorizontal size={19} aria-hidden="true" />}</span>
                    {!listDesign && (filterOpen ? "필터 닫기" : "필터")}
                </button>
                <span className="catalog__count" role="status">{listDesign ? `상품 ${filtered.length}개` : `${filtered.length}개 상품`}</span>
                {listDesign && <Link className="catalog__finder" to="/bike-finder" state={{ returnViaHistory: true }}>자전거 파인더 <span className="catalog__finder-icon"><img src={toolbarAsset("finder-mark.png")} alt="" /></span></Link>}
                <div className="catalog__sort" onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setSortOpen(false);
                }} onKeyDown={(event) => {
                    if (event.key === "Escape" && sortOpen) {
                        event.currentTarget.querySelector("button")?.focus();
                        setSortOpen(false);
                    }
                }}>
                    <button type="button" aria-expanded={sortOpen} aria-controls="catalog-sort-options" aria-label={`정렬: ${sort}`} onClick={() => setSortOpen(!sortOpen)}>{listDesign ? sort : `정렬: ${sort}`} {listDesign
                        ? <span className="catalog__sort-chevron" aria-hidden="true"><img src={toolbarAsset("chevron-down.svg")} alt="" /></span>
                        : <span className="catalog-arrow catalog-arrow--down" aria-hidden="true" />}</button>
                    <ul id="catalog-sort-options" hidden={!sortOpen}>
                        {sorts.map((option) => (
                            <li key={option}><button type="button" aria-pressed={sort === option} onClick={(event) => {
                                setSort(option);
                                setPage(1);
                                event.currentTarget.closest(".catalog__sort")?.querySelector("button")?.focus();
                                setSortOpen(false);
                            }}>{option}{sort === option && (listDesign
                                ? <span className="catalog__sort-check" aria-hidden="true"><img src={toolbarAsset("check.svg")} alt="" /></span>
                                : <Check size={16} aria-hidden="true" />)}</button></li>
                        ))}
                    </ul>
                </div>
            </div>
            <div className="catalog__layout" data-filter-open={filterOpen}>
                <aside id="catalog-filters" className="catalog__filter" inert={!filterOpen} aria-label="상품 필터">
                    <div className="catalog__filter-content">
                        {!listDesign && <div className="catalog__filter-title"><h2>Filters</h2><button type="button" aria-label="필터 패널 닫기" onClick={() => setFilterOpen(false)}><X size={18} /></button></div>}
                        {listDesign && (selectedFilters.length > 0 || priceActive) && <div className="catalog__active">
                            {selectedFilters.map(({ key, value }) => <button key={`${key}-${value}`} type="button"
                                aria-label={`${value} 필터 해제`} onClick={() => toggleFilter(key, value)}>{value}<X size={12} aria-hidden="true" /></button>)}
                            {priceActive && <button type="button" onClick={() => updatePrice([0, lastPrice])}>가격 범위 <X size={12} aria-hidden="true" /></button>}
                            <button className="catalog__reset" type="button" onClick={() => {
                                setFilters({});
                                updatePrice([0, lastPrice]);
                            }}>초기화</button>
                        </div>}
                        <details open>
                            <summary>카테고리</summary>
                            {renderOptions("카테고리", categoryOptions)}
                        </details>
                        {listDesign && !isEquipment && !isSale && <details open>
                            <summary>그룹</summary>
                            {renderOptions("그룹", filterGroups[0].options)}
                        </details>}
                        {listDesign && priceFilter}
                        {!isEquipment && !isSale && filterGroups.filter(({ label }) => !listDesign || (label !== "그룹" && label !== "가격")).map(({ label, key = label, options, limit, style }) => {
                            const expanded = expandedGroups.includes(label);
                            const choices = [...new Set([...options, ...products.flatMap((product) => filterValues(product, key))])];
                            return (
                                <details key={label} open={listDesign || undefined}>
                                    <summary>{label}</summary>
                                    {key === "브랜드" && <p>브랜드</p>}
                                    {renderOptions(key, expanded ? choices : choices.slice(0, limit ?? choices.length), style)}
                                    {key === "브랜드" && <><p>구성</p>{renderOptions("구성", [...new Set(["1x", "2x", "11 · 12 · 13-Speed", ...products.flatMap((product) => filterValues(product, "구성"))])])}</>}
                                    {limit && <button className="catalog__filter-more" type="button" aria-expanded={expanded} onClick={() => {
                                        setExpandedGroups((current) => expanded ? current.filter((group) => group !== label) : [...current, label]);
                                    }}>{expanded ? "접기" : "더 보기"}</button>}
                                </details>
                            );
                        })}
                        <button className="catalog__filter-apply" type="button" onClick={() => setFilterOpen(false)}>상품 {filtered.length}개 보기</button>
                    </div>
                </aside>
                <div className="catalog__results">
                    {sorted.length === 0 && <p role="status">선택한 조건에 맞는 상품이 없어요.</p>}
                    <ul className="catalog__grid">
                        {sorted.slice((page - 1) * pageSize, page * pageSize).map((product) => (
                            <ProductCard key={product.id} product={product}
                                compared={comparison.includes(product.id)}
                                compareDisabled={comparison.length >= comparisonLimit && !comparison.includes(product.id)}
                                onCompare={toggleComparison} />
                        ))}
                    </ul>
                    <Pagination className="catalog__pagination" label="상품 목록 페이지" page={page} pageCount={pages} onPageChange={setPage} nextContent={<>다음 <span className="catalog-arrow" aria-hidden="true" /></>} />
                </div>
            </div>
            {comparison.length > 0 && (
                <aside className="catalog-compare" aria-label="제품 비교" data-collapsed={comparisonCollapsed}>
                    <div className="catalog-compare__summary">
                        <strong>제품 비교</strong>
                        <div className="catalog-compare__count"><span aria-live="polite">{comparison.length} / {comparisonLimit}</span>
                            {!comparisonCollapsed && <button type="button" onClick={() => setComparison([])}>초기화</button>}
                        </div>
                        {comparisonCollapsed && (
                            <div className="catalog-compare__mini-slots" aria-hidden="true">
                                {Array.from({ length: comparisonLimit }, (_, index) => (
                                    <span key={index} data-filled={index < comparison.length} />
                                ))}
                            </div>
                        )}
                        <button type="button" aria-label={comparisonCollapsed ? "비교 영역 펼치기" : "비교 영역 접기"}
                            aria-expanded={!comparisonCollapsed} aria-controls="catalog-compare-slots"
                            onClick={() => setComparisonCollapsed((current) => !current)}>
                            {!comparisonCollapsed && "접기 "}
                            <span className={`catalog-arrow catalog-arrow--${comparisonCollapsed ? "up" : "down"}`} aria-hidden="true" />
                        </button>
                    </div>
                    <ul id="catalog-compare-slots" className="catalog-compare__slots" hidden={comparisonCollapsed}>
                        {comparedProducts.map(({ id, name, price, image, page }) => (
                            <li key={id} className="catalog-compare__product">
                                <div className="catalog-compare__thumbnail" aria-hidden="true">{image && <ProductThumbnail src={image} />}</div>
                                <div><strong title={name}>{name}</strong><p>{formatProductPrice(price, page?.priceFrom)}</p></div>
                                <button type="button" aria-label={`${name} 비교에서 제거`} onClick={() => removeComparison(id)}><X size={16} /></button>
                            </li>
                        ))}
                        {Array.from({ length: comparisonLimit - comparison.length }, (_, index) => (
                            <li className="catalog-compare__empty" key={index}>＋ 비교할 제품 추가</li>
                        ))}
                    </ul>
                    <button className="catalog-compare__submit" type="button" hidden={comparisonCollapsed} disabled={comparison.length < 2}
                        onClick={() => comparisonDialog.current?.showModal()}>
                        비교하기 ({comparison.length})
                        {comparison.length < 2 && <small>2개 이상 선택 시 활성</small>}
                    </button>
                </aside>
            )}
            <dialog ref={comparisonDialog} className="catalog-compare-dialog" aria-labelledby="catalog-compare-title">
                <div className="catalog-compare-dialog__heading">
                    <h2 id="catalog-compare-title">제품 비교</h2>
                    <form method="dialog"><button aria-label="제품 비교 닫기"><X size={20} /></button></form>
                </div>
                <div className="catalog-compare-dialog__table">
                    <table>
                        <thead><tr><th scope="col">항목</th>{comparedProducts.map(({ id, name }) => <th scope="col" key={id}>{name}</th>)}</tr></thead>
                        <tbody>
                            <tr><th scope="row">카테고리</th>{comparedProducts.map(({ id, category }) => <td key={id}>{category}</td>)}</tr>
                            <tr><th scope="row">가격</th>{comparedProducts.map(({ id, price, page }) => <td key={id}>{formatProductPrice(price, page?.priceFrom)}</td>)}</tr>
                            <tr><th scope="row">구성</th>{comparedProducts.map(({ id, detail }) => <td key={id}>{detail ?? "—"}</td>)}</tr>
                        </tbody>
                    </table>
                </div>
            </dialog>
        </section>
    );
}
