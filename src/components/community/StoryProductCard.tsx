import { useState } from "react";
import { Link } from "react-router-dom";
import { addCartItem } from "../../data/commerce";
import { formatProductPrice, products } from "../../data/products";
import { productDetailPage } from "../../data/verifiedProductOptions";

type StoryProduct = { productId?: string; name: string; placement: string; summary: string; image: string; url: string };

// 스토리 하단 "이 스토리의 제품" 카드: 상품 데이터가 있으면 사진·이름·가격을 가져오고 상세 페이지와 장바구니로 연결
export function StoryProductCard({ item }: { item: StoryProduct }) {
    const product = products.find(({ id }) => id === item.productId);
    const page = product && productDetailPage(product);
    const color = page?.colors?.[0];
    const sizes = color?.sizes ?? page?.sizes ?? [];
    const [choosing, setChoosing] = useState(false);
    const [status, setStatus] = useState<"" | "added" | "error">("");

    // 상품 상세와 같은 id 규칙이라 상세에서 담은 같은 옵션과 수량이 합쳐짐
    const addToCart = async (size: string | number | null) => {
        if (!product || product.price === null) return;
        try {
            await addCartItem({
                id: JSON.stringify([product.id, color?.name, size]),
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                image: page?.gallery?.[0]?.image ?? product.image,
                pickupOnly: page?.pickupOnly,
                options: [color ? `색상 ${color.name}` : "", size === null ? "" : `사이즈 ${size}`].filter(Boolean),
            });
            setStatus("added");
            setChoosing(false);
        } catch {
            setStatus("error");
        }
    };

    return (
        <article>
            <img src={product?.image ?? item.image} alt="" width={290} height={290} loading="lazy" />
            <div>
                <span className="community-detail__badge">{item.placement}</span>
                <h3>{product?.name ?? item.name}</h3>
                <p>{item.summary}</p>
                <strong>{product ? formatProductPrice(product.price) : "공식몰에서 가격·재고 확인"}</strong>
                <div className="story-detail__product-actions">
                    {product
                        ? <Link className="community-detail__button" to={`/products/${product.id}`}>제품 보기</Link>
                        : <a className="community-detail__button" href={item.url}>제품 보기</a>}
                    {product && product.price !== null && (
                        <button type="button" className="story-detail__cart" aria-expanded={sizes.length ? choosing : undefined}
                            onClick={() => { setStatus(""); if (sizes.length) setChoosing(!choosing); else void addToCart(null); }}>장바구니</button>
                    )}
                </div>
                {/* 사이즈가 있는 상품은 사이즈를 골라야 담김 */}
                {choosing && (
                    <div className="story-detail__sizes" role="group" aria-label={`${product?.name} 사이즈 선택`}>
                        {sizes.map(({ value, available }) => (
                            <button type="button" key={value} disabled={available === false} onClick={() => { void addToCart(value); }}>{value}</button>
                        ))}
                    </div>
                )}
                {status === "added" && <p className="story-detail__cart-status" role="status">장바구니에 담았어요. <Link to="/cart">장바구니 보기</Link></p>}
                {status === "error" && <p className="story-detail__cart-status" role="alert">장바구니에 담지 못했어요.</p>}
            </div>
        </article>
    );
}
