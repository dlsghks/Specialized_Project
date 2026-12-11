import { Link } from "react-router-dom";
import type { AccountEntry } from "../../../data/accountActivity";
import type { CartItem } from "../../../data/commerce";
import { products, won } from "../../../data/products";
import { ProductThumbnail } from "../../../components/products/ProductThumbnail";

const recommendations = ["물통 케이지", "헬멧", "타이어", "안장"].flatMap((category) => {
    const product = products.find((item) => item.category === category && item.image && item.price !== null);
    return product ? [product] : [];
});

export function CartMerchandise({ wishlist, pending, onAdd }: {
    wishlist: AccountEntry[];
    pending: boolean;
    onAdd: (item: CartItem) => void;
}) {
    return <>
        {wishlist.length > 0 && <section className="order-merch order-merch--wishlist"><h2>위시리스트 <small>상품 {wishlist.length}개</small></h2>
            <div>{wishlist.slice(0, 4).map((entry) => {
                const href = entry.href ?? (entry.productId ? `/products/${entry.productId}` : "/mypage?section=wishlist");
                const item = entry.cartItem;
                const price = item?.price ?? products.find(({ id }) => id === entry.productId)?.price;
                return <article className="order-merch__card" key={entry.id}>
                    <Link to={href}>
                        {entry.image && <ProductThumbnail src={entry.image} />}<strong>{entry.title}</strong>
                        {entry.details && <small title={entry.details}>{entry.details}</small>}
                        {price != null && <strong>{won.format(price)}</strong>}
                    </Link>
                    {item
                        ? <button className="order-button" type="button" disabled={pending} onClick={() => onAdd(item)}>장바구니에 담기</button>
                        : <Link className="order-button" to={href}>상품 보기</Link>}
                </article>;
            })}</div>
        </section>}
        {recommendations.length > 0 && <section className="order-merch"><h2>라이딩에 함께 챙겨보세요</h2><div>{recommendations.map((item) => (
            <Link key={item.id} to={`/products/${item.id}`}>{item.image && <ProductThumbnail src={item.image} />}<strong>{item.name}</strong><small>{item.price !== null && won.format(item.price)}</small></Link>
        ))}</div></section>}
    </>;
}
