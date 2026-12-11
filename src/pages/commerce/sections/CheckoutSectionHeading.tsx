// 주문서 카드 상단 제목. 편집을 누르면 같은 카드의 첫 입력칸으로 이동한다.
export function CheckoutSectionHeading({ title, description, editable = false, level = 2 }: {
    title: string; description?: string; editable?: boolean; level?: 2 | 3;
}) {
    const Heading = level === 2 ? "h2" : "h3";
    return <header className="order-block__heading">
        <div><Heading>{title}</Heading>{description && <p>{description}</p>}</div>
        {editable && <button className="order-button order-block__edit" type="button" aria-label={`${title} 편집`} onClick={(event) => {
            event.currentTarget.closest("section")?.querySelector<HTMLInputElement>("input:not([type='checkbox'], [type='radio'], :disabled)")?.focus();
        }}>편집</button>}
    </header>;
}
