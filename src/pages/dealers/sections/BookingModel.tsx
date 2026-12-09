type ModelOption = { id: string; name: string; image?: string };
type SizeOption = { value: string | number; available: boolean };

export function BookingModel({ models, model, sizes, size, message, onModelChange, onSizeChange }: {
    models: readonly ModelOption[];
    model: string;
    sizes: readonly SizeOption[];
    size: string;
    message: string;
    onModelChange: (id: string) => void;
    onSizeChange: (value: string) => void;
}) {
    return <section>
        <h2>모델 · 사이즈 선택</h2>
        <p>{message}</p>
        <h3>모델 선택</h3>
        <div className="test-ride__models">
            {models.map((bike) => <button key={bike.id} type="button" aria-pressed={model === bike.id} onClick={() => onModelChange(bike.id)}>
                {bike.image && <img src={bike.image} alt="" />}
                <strong>{bike.name}</strong><span aria-hidden="true">{model === bike.id ? "●" : "○"}</span>
            </button>)}
        </div>
        <h3>사이즈 선택</h3>
        <div className="test-ride__sizes">
            {sizes.map(({ value, available }) => <button key={value} type="button" disabled={!available}
                aria-pressed={size === String(value)} onClick={() => onSizeChange(String(value))}>
                {value}{!available && <small className="test-ride__soldout">품절</small>}
            </button>)}
        </div>
        {model ? <small className="test-ride__demo-note">일부 사이즈의 품절 상태는 시연용 예시입니다.</small> : <p>먼저 모델을 선택해 주세요.</p>}
    </section>;
}
