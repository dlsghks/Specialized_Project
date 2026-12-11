import { useRef, type RefObject } from "react";
import { Link } from "react-router-dom";
import { standardProductSpecs } from "../../data/standardProductSpecs";
import { studioPhotoProps } from "./removePhotoBackground";
import { ArrowDownToLine } from "lucide-react";
import { formatProductPrice, products, won } from "../../data/products";
import { riderReviewImage, riderReviewPath, riderReviews, type RiderReview } from "../../data/riderReviews";
import type { Product, ProductDetailData, ProductSize } from "../../data/productTypes";

type ProductDetailSectionsProps = {
    product: Product;
    page?: ProductDetailData;
    detailsUrl?: string;
    size: ProductSize | null;
    premium: boolean;
    geometryPanel: RefObject<HTMLDetailsElement | null>;
    matchingReviews: readonly RiderReview[];
    showReviews: boolean;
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

export function ProductDetailSections({ product, page = {}, detailsUrl, size, premium, geometryPanel, matchingReviews, showReviews }: ProductDetailSectionsProps) {
    const { intro, story, features, highlights, specifications, geometry, manual, grades, frames, reviews } = page;
    const specsPanel = useRef<HTMLDetailsElement>(null);
    const recordedSpecs = new Map<string, string>([["분류", product.category]]);
    const subtitle = page.subtitle ?? product.detail;
    if (subtitle) recordedSpecs.set("제품 정보", subtitle);
    for (const [label, value] of highlights ?? []) recordedSpecs.set(label, value);
    for (const [label, values] of Object.entries(product.filters ?? {})) {
        if (values.length && !recordedSpecs.has(label)) recordedSpecs.set(label, values.join(" · "));
    }
    const options = page.sizes ?? page.colors?.flatMap((color) => color.sizes ?? []);
    if (options?.length) recordedSpecs.set("사이즈", [...new Set(options.map(({ value }) => value))].join(" · "));
    const sizes = [...new Set(options?.map(({ value }) => value) ?? [])];
    const standard = premium ? undefined : standardProductSpecs(product, page, sizes);
    const specRows = standard?.rows ?? (specifications?.length ? specifications : [...recordedSpecs])
        .map(([label, value]) => ({ label, value, example: false }));
    const specHighlights = standard?.highlights ?? highlights?.map(([label, value]) => ({ label, value, example: false }));
    const hasSpecRows = !!standard || !!specifications?.length || recordedSpecs.size > 1;
    const specGeometry = geometry?.rows.length ? geometry : standard?.exampleGeometry;
    const hasSpecifications = specifications?.length || geometry?.rows.length || manual;
    const previewReviews = premium ? matchingReviews : matchingReviews.slice(0, 2);
    const related = product.id === "4223511" ? products.find(({ id }) => id === "4223512") : undefined;
    const technicalSpecs = standard?.technical;
    const exampleBadge = <small className="product-specs__example">예시</small>;
    const [checkLabel, checkText] = purchaseChecks[product.category] ??
        ["옵션 확인", "구매 전에 선택한 옵션과 사용 중인 장비와의 호환 여부를 확인해 보세요."];

    const showSpecifications = () => {
        if (!specsPanel.current) return;
        specsPanel.current.open = true;
        specsPanel.current.querySelector("summary")?.focus({ preventScroll: true });
        specsPanel.current.scrollIntoView({ block: "start" });
    };

    return (
        <div className="product-detail__content product-detail__sections">
            <section className="product-shopping" aria-labelledby="product-shopping-title">
                <h2 id="product-shopping-title">쇼핑 안내</h2>
                <dl className="product-detail__rows">
                    <div><dt>상품 재고 및 수령</dt><dd>컬러와 사이즈를 선택한 후 매장별 재고와 수령 가능 여부를 확인해 주세요.</dd></div>
                    <div><dt>배송 및 픽업</dt><dd>상품 상세에서 집으로 수령 또는 매장 수령을 선택해 주세요.</dd></div>
                    <div><dt>교환 · 반품 및 보증</dt><dd>교환·반품 조건과 보증 범위는 구매처에서 확인해 주세요. {detailsUrl && <a href={detailsUrl} target="_blank" rel="noreferrer">공식 상품 정보 보기</a>}</dd></div>
                    {!hasSpecifications && <div><dt>{checkLabel}</dt><dd>{checkText}</dd></div>}
                </dl>
                {product.price !== null && <p>장바구니와 바로 구매는 가상 주문 기능입니다.{page.priceFrom && " 가상 주문에는 표시된 시작가가 적용됩니다."}{page.officialPriceReference && " 실제 가격과 재고는 공식몰에서 확인해 주세요."}</p>}
            </section>
            {intro && (
                <section className="product-intro">
                    <h2>{intro.title}</h2><p>{intro.subtitle}</p><p>{intro.description}</p>
                </section>
            )}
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

            {(hasSpecRows || hasSpecifications) && (
                <section className="product-specs" aria-labelledby="product-specs-title">
                    <div className="product-specs__heading">
                        <h2 id="product-specs-title">한눈에 보는 주요 스펙</h2>
                        {hasSpecRows && <button type="button" onClick={showSpecifications}>전체 스펙 보기</button>}
                    </div>
                    {!!specHighlights?.length && (
                        <dl className="product-specs__grid">
                            {specHighlights.map(({ label, value, example }) => <div key={label}><dt>{label}</dt><dd>{value} {example && exampleBadge}</dd></div>)}
                        </dl>
                    )}
                    {hasSpecRows && (
                        <details ref={specsPanel} open>
                            <summary>{standard || specifications?.length ? "상세 스펙" : "등록된 상품 정보"}</summary>
                            {standard && (specRows.some(({ example }) => example) || standard.exampleGeometry) &&
                                <p className="product-specs__example-note">‘예시’ 표시는 화면 구성용으로 넣은 값입니다.</p>}
                            <dl className="product-detail__rows">{specRows.map(({ label, value, example }) => <div key={label}><dt>{label}</dt><dd>{value} {example && exampleBadge}</dd></div>)}</dl>
                            {!specifications?.length && detailsUrl && <a className="product-specs__source" href={detailsUrl} target="_blank" rel="noreferrer">제조사 상세 스펙 확인</a>}
                        </details>
                    )}
                    {!!specGeometry?.rows.length && (
                        <details ref={geometryPanel} open>
                            <summary><span>{standard ? "사이즈 · 지오메트리" : "지오메트리"} {standard?.exampleGeometry && exampleBadge}</span></summary>
                            <div className="product-specs__table" tabIndex={0} role="region" aria-label="사이즈별 지오메트리">
                                <table>
                                    <thead><tr><th scope="col">사이즈</th>{specGeometry.sizes.map((value) => <th scope="col" key={value} data-selected={value === size}>{value}</th>)}</tr></thead>
                                    <tbody>{specGeometry.rows.map(({ label, values }) => (
                                        <tr key={label}>
                                            <th scope="row">{label}</th>
                                            {specGeometry.sizes.map((value, index) => <td key={value} data-selected={value === size}>{values[index] ?? "—"}</td>)}
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        </details>
                    )}
                    {premium && !!features?.items.length && (
                        <details>
                            <summary>기술적 특징</summary>
                            <dl>{features.items.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
                        </details>
                    )}
                    {!!technicalSpecs?.length && (
                        <div className="product-specs__technical">
                            <h2>기술적 특징</h2>
                            <dl>{technicalSpecs.map(({ label, value, example }) => <div key={label}><dt>{label}</dt><dd>{value} {example && exampleBadge}</dd></div>)}</dl>
                        </div>
                    )}
                    {manual && (
                        <div className="product-specs__manual">
                            <strong>설명서 다운로드</strong>
                            <a href={manual.url} target="_blank" rel="noreferrer">{manual.label} <ArrowDownToLine size={15} aria-hidden="true" /></a>
                        </div>
                    )}
                </section>
            )}


            {!!grades?.items.length && (
                <section aria-labelledby="product-grades-title">
                    <h2 id="product-grades-title">{grades.title}</h2>
                    <div className="product-grades">
                        {grades.items.map(({ productId, name, price, image, specs }) => (
                            <article key={productId} data-current={productId === product.id}>
                                <span className="product-card-image"><img src={image} {...studioPhotoProps({ image }, image, true)} alt="" loading="lazy" width={800} height={450} /></span>
                                <div>
                                    {productId === product.id ? <h3>{name} <small>보는 중</small></h3> : <h3><Link to={`/products/${productId}`}>{name}</Link></h3>}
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
                        {frames.items.map(({ productId, name, detail, price, image }) => (
                            <Link key={productId} to={`/products/${productId}`}>
                                <span className="product-card-image"><img src={image} {...studioPhotoProps({ image }, image, true)} alt="" loading="lazy" width={680} height={680} /></span>
                                <h3>{name}</h3>
                                <p>{detail}</p>
                                <strong>{won.format(price)}</strong>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
            {showReviews && (
                <section id="product-reviews" aria-labelledby="product-reviews-title">
                    <h2 id="product-reviews-title">라이더 구매 후기</h2>
                    {previewReviews.length > 0 ? <div className="product-reviews__cards">
                        {previewReviews.map((review) => {
                            const sample = riderReviews.some(({ id }) => id === review.id);
                            const reviewType = sample ? "예시 후기" : "라이딩 후기";
                            const reviewSize = review.rider[2] && review.rider[2] !== "—" ? ` / ${review.rider[2]} 사이즈` : "";
                            return premium ? (
                                <Link key={review.id} to={riderReviewPath(review.id)} className="product-review-card">
                                    <img className="product-review-card__photo" src={riderReviewImage(review.image)} alt="" loading="lazy" />
                                    <div className="product-review-card__content">
                                        <div className="product-review-card__body">
                                            <p className="product-review-card__meta">{reviewType}{reviewSize}</p>
                                            <h3>{review.title}</h3>
                                            <p className="product-review-card__excerpt">{review.body}</p>
                                        </div>
                                        <div className="product-review-card__footer">
                                            <p>{review.author || (sample ? "예시 후기" : "라이더")} <time dateTime={review.date}>{review.date.slice(5, 10).replace("-", ".")}</time></p>
                                            <span className="product-review-card__arrow" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}images/product-detail/review-arrow.svg`} alt="" /></span>
                                        </div>
                                    </div>
                                </Link>
                            ) : (
                                <Link key={review.id} to={riderReviewPath(review.id)}>
                                    <img src={riderReviewImage(review.image)} alt="" loading="lazy" />
                                    <div>
                                        <small>{sample ? "예시 후기" : "라이더 후기"}{reviewSize}</small>
                                        <h3>{review.title}</h3><p>{review.body}</p>
                                        <small>{review.author} {review.date}</small>
                                    </div>
                                    <span aria-hidden="true">→</span>
                                </Link>
                            );
                        })}
                    </div> : <div className="product-reviews">
                        <p>아직 등록된 라이더 구매 후기가 없어요.</p>
                        {reviews && <a href={reviews.url} target="_blank" rel="noreferrer">공식 상품 페이지 보기</a>}
                    </div>}
                </section>
            )}
            {related && (
                <section className="product-related">
                    <h2>함께 살펴볼 그래블 자전거</h2>
                    <Link to={`/products/${related.id}`}>
                        {related.image && <span className="product-card-image"><img src={related.image} {...studioPhotoProps({ image: related.image }, related.image, true)} alt="" loading="lazy" /></span>}
                        <div><h3>{related.name}</h3><p>{related.page?.colors?.[0]?.name}</p><strong>{formatProductPrice(related.price)}</strong></div>
                    </Link>
                </section>
            )}
        </div>
    );
}
