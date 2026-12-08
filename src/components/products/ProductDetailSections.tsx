import { useRef, type RefObject } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine } from "lucide-react";
import { won } from "../../data/products";
import type { Product, ProductDetailData, ProductSize } from "../../data/productTypes";

type ProductDetailSectionsProps = {
    product: Product;
    page?: ProductDetailData;
    variant?: NonNullable<ProductDetailData["colors"]>[number];
    size: ProductSize | null;
    geometryPanel: RefObject<HTMLDetailsElement | null>;
};

const purchaseChecks: Readonly<Partial<Record<string, readonly [string, string]>>> = {
    로드: ["프레임 핏", "사이즈별 지오메트리와 현재 자전거의 스택·리치를 비교해 보세요."],
    산악: ["프레임 핏", "프레임 사이즈와 주로 타는 코스에 맞는 구성을 확인해 보세요."],
    그래블: ["프레임 핏", "프레임 사이즈와 주로 타는 노면에 맞는 타이어 규격을 확인해 보세요."],
    아동용: ["사이즈 선택", "탑승자의 키와 인심을 기준으로 권장 사이즈를 확인해 보세요."],
    프레임셋: ["부품 호환", "별도로 장착할 휠, 구동계, 콕핏의 규격을 확인해 보세요."],
    타이어: ["장착 규격", "현재 휠의 지름, 림 폭, 프레임이 허용하는 타이어 폭을 확인해 보세요."],
    휠: ["장착 규격", "액슬 규격, 브레이크 방식, 프리허브 호환성을 확인해 보세요."],
    핸들바: ["콕핏 규격", "핸들바 폭과 스템 또는 클램프 규격을 확인해 보세요."],
    안장: ["안장 폭", "기존 안장 폭과 시트포스트의 레일 호환성을 확인해 보세요."],
    헬멧: ["착용 사이즈", "머리둘레를 재고 해당 모델의 제조사 사이즈표와 비교해 보세요."],
    슈즈: ["착용 사이즈", "발 길이와 클릿 장착 규격을 확인해 보세요."],
};

export function ProductDetailSections({ product, page = {}, variant, size, geometryPanel }: ProductDetailSectionsProps) {
    const { story, features, highlights, specifications, geometry, manual, grades, frames, reviews } = page;
    const specsPanel = useRef<HTMLDetailsElement>(null);
    const hasSpecifications = specifications?.length || geometry?.rows.length || manual;
    const detailsUrl = variant?.purchaseUrl ?? page.purchaseUrl;
    const availableSizes = (variant?.sizes ?? page.sizes)?.filter((option) => option.available !== false).map(({ value }) => value).join(" · ");
    const attributes = new Map<string, string>([["모델명", product.name], ["분류", product.category]]);
    if (product.detail) attributes.set("제품 정보", product.detail);
    if (page.subtitle) attributes.set("구성", page.subtitle);
    for (const [label, values] of Object.entries(product.filters ?? {})) {
        if (values.length) attributes.set(label, values.join(" · "));
    }
    if (variant) attributes.set("현재 색상", variant.name);
    if (availableSizes) attributes.set(variant ? "이 색상의 사이즈" : "선택 가능한 사이즈", availableSizes);
    const [checkLabel, checkText] = purchaseChecks[product.category] ??
        ["옵션 확인", "구매 전에 선택한 옵션과 사용 중인 장비와의 호환 여부를 확인해 보세요."];

    const showSpecifications = () => {
        if (!specsPanel.current) return;
        specsPanel.current.open = true;
        specsPanel.current.scrollIntoView();
    };

    return (
        <div className="product-detail__content product-detail__sections">
            {story && (
                <section className="product-story" aria-labelledby="product-story-title">
                    <img src={story.image} alt="" loading="lazy" width={1500} height={844} />
                    <div><h2 id="product-story-title">{story.title}</h2><p>{story.description}</p></div>
                </section>
            )}

            {!!features?.items.length && (
                <section aria-labelledby="product-features-title">
                    <h2 id="product-features-title">{features.title}</h2>
                    <div className="product-features">
                        {features.items.map(({ title, text, image }) => (
                            <article key={title}>
                                <img src={image} alt="" loading="lazy" />
                                <div><h3>{title}</h3><p>{text}</p></div>
                            </article>
                        ))}
                    </div>
                </section>
            )}

            {(!!highlights?.length || hasSpecifications) && (
                <section className="product-specs" aria-labelledby="product-specs-title">
                    <div className="product-specs__heading">
                        <h2 id="product-specs-title">한눈에 보는 주요 스펙</h2>
                        {!!specifications?.length && <button type="button" onClick={showSpecifications}>전체 스펙 보기</button>}
                    </div>
                    {!!highlights?.length && (
                        <dl className="product-specs__grid">
                            {highlights.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                        </dl>
                    )}
                    {!!specifications?.length && (
                        <details ref={specsPanel}>
                            <summary>상세 스펙</summary>
                            <dl>{specifications.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                        </details>
                    )}
                    {!!geometry?.rows.length && (
                        <details ref={geometryPanel} open>
                            <summary>지오메트리</summary>
                            <div className="product-specs__table" tabIndex={0} role="region" aria-label="사이즈별 지오메트리">
                                <table>
                                    <thead><tr><th scope="col">사이즈</th>{geometry.sizes.map((value) => <th scope="col" key={value} data-selected={value === size}>{value}</th>)}</tr></thead>
                                    <tbody>{geometry.rows.map(({ label, values }) => (
                                        <tr key={label}>
                                            <th scope="row">{label}</th>
                                            {geometry.sizes.map((value, index) => <td key={value} data-selected={value === size}>{values[index] ?? "—"}</td>)}
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        </details>
                    )}
                    {!!features?.items.length && (
                        <details>
                            <summary>기술적 특징</summary>
                            <dl>{features.items.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
                        </details>
                    )}
                    {manual && (
                        <div className="product-specs__manual">
                            <strong>설명서 다운로드</strong>
                            <a href={manual.url} target="_blank" rel="noreferrer">{manual.label} <ArrowDownToLine size={15} aria-hidden="true" /></a>
                        </div>
                    )}
                </section>
            )}


            <section className="product-shopping" aria-labelledby="product-shopping-title">
                <h2 id="product-shopping-title">상품 정보 및 구매 안내</h2>
                <div className="product-shopping__grid">
                    <div>
                        <h3>제품 정보</h3>
                        <dl>
                            {[...attributes].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                        </dl>
                    </div>
                    <div>
                        <h3>구매 전 확인</h3>
                        <dl>
                            <div><dt>{checkLabel}</dt><dd>{checkText}</dd></div>
                            <div><dt>수령 방법</dt><dd>{page.pickupOnly ? "매장에서 수령하는 상품이에요." :
                                product.price === null ? "공식 상품 페이지 또는 대리점에서 구매·수령 방법을 확인해 주세요." :
                                    "주문 단계에서 배송 또는 매장 픽업을 선택할 수 있어요."}</dd></div>
                        </dl>
                        {detailsUrl
                            ? <a href={detailsUrl} target="_blank" rel="noreferrer">공식 상품 정보 보기</a>
                            : <Link to="/dealers">가까운 대리점 찾기</Link>}
                    </div>
                </div>
            </section>

            {!!grades?.items.length && (
                <section aria-labelledby="product-grades-title">
                    <h2 id="product-grades-title">{grades.title}</h2>
                    <div className="product-grades">
                        {grades.items.map(({ name, price, image, specs, url }) => (
                            <article key={name} data-current={!url}>
                                <img src={image} alt="" loading="lazy" width={800} height={450} />
                                <div>
                                    {url ? <h3><a href={url} target="_blank" rel="noreferrer">{name}</a></h3> : <h3>{name} <small>보는 중</small></h3>}
                                    <p>{won.format(price)}</p>
                                    <dl>{grades.labels.map((label, index) => <div key={label}><dt>{label}</dt><dd>{specs[index] ?? "—"}</dd></div>)}</dl>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            )}

            {!!frames?.items.length && (
                <section aria-labelledby="product-frames-title">
                    <h2 id="product-frames-title">{frames.title}</h2>
                    <div className="product-frames">
                        {frames.items.map(({ name, detail, price, image, url }) => (
                            <a key={url} href={url} target="_blank" rel="noreferrer">
                                <img src={image} alt="" loading="lazy" width={680} height={680} />
                                <h3>{name}</h3>
                                <p>{detail}</p>
                                <strong>{won.format(price)}</strong>
                            </a>
                        ))}
                    </div>
                </section>
            )}
            {reviews && (
                <section id="product-reviews" aria-labelledby="product-reviews-title">
                    <h2 id="product-reviews-title">라이더 구매 후기</h2>
                    <div className="product-reviews">
                        <p>{reviews.label}에서 이 모델의 구매 후기를 확인할 수 있어요.</p>
                        <a href={reviews.url} target="_blank" rel="noreferrer">공식 구매 후기 보기</a>
                    </div>
                </section>
            )}
        </div>
    );
}
