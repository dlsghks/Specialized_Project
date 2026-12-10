import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { roadSizeChart, sizeForHeight, type SizeUnit } from "../../data/sizeChart";
import "../../styles/components/SizeGuideDialogs.scss";

type DialogProps = { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode };

function SizeDialog({ open, onClose, label, className, children }: DialogProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const node = dialog.current;
        if (open && node && !node.open) node.showModal();
        if (!open && node?.open) node.close();
    }, [open]);
    return createPortal(
        <dialog ref={dialog} className={`size-dialog ${className ?? ""}`} aria-label={label} onClose={onClose}
            onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
            <button type="button" className="size-dialog__close" aria-label="닫기" onClick={onClose}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </button>
            {open && children}
        </dialog>,
        document.body,
    );
}

/** 공식 사이트의 "사이즈표" 모달: 키(cm)·키(in)별 프레임 사이즈 */
export function SizeChartDialog({ open, onClose, series }: { open: boolean; onClose: () => void; series: string }) {
    const table = (unit: SizeUnit) => <div className="size-dialog__chart">
        <h3>{series}</h3>
        <table>
            <thead><tr><th scope="col">Height ({unit === "cm" ? "Cm" : "In"})</th><th scope="col">Size</th></tr></thead>
            <tbody>{roadSizeChart.map((row) => <tr key={row.size}><td>{row[unit].join("-")}</td><td>{row.size}</td></tr>)}</tbody>
        </table>
    </div>;
    return <SizeDialog open={open} onClose={onClose} label="사이즈표" className="size-dialog--chart">
        <h2>사이즈표</h2>
        <div className="size-dialog__charts">{table("cm")}{table("inch")}</div>
    </SizeDialog>;
}

/** 공식 사이트의 "나의 사이즈 알아보기" 모달: 키를 입력하면 추천 사이즈를 계산 */
export function SizeFinderDialog({ open, onClose, sizes, onSelect }: {
    open: boolean;
    onClose: () => void;
    /** 이 모델에서 고를 수 있는 사이즈. 추천 사이즈가 여기에 있으면 바로 선택할 수 있다. */
    sizes?: string[];
    onSelect?: (size: string) => void;
}) {
    const [unit, setUnit] = useState<SizeUnit>("cm");
    const [value, setValue] = useState("");
    const [result, setResult] = useState<{ height: number; size?: string }>();
    useEffect(() => { if (!open) { setValue(""); setResult(undefined); } }, [open]);
    const height = Number(value);
    const submit = () => { if (height > 0) setResult({ height, size: sizeForHeight(height, unit)?.size }); };
    const switchUnit = () => { setUnit((current) => current === "cm" ? "inch" : "cm"); setValue(""); setResult(undefined); };
    const [min, max] = [roadSizeChart[0][unit][0], roadSizeChart[roadSizeChart.length - 1][unit][1]];
    const selectable = result?.size && sizes?.includes(result.size);

    return <SizeDialog open={open} onClose={onClose} label="나의 사이즈 알아보기" className="size-dialog--finder">
        <form className="size-dialog__panel" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <div className="size-dialog__panel-head">
                <h2>나의 사이즈 알아보기</h2>
                <div className="size-dialog__unit">
                    <span aria-hidden="true">인치법</span>
                    <button type="button" role="switch" aria-checked={unit === "cm"} aria-label="미터법 사용" onClick={switchUnit}><i /></button>
                    <span aria-hidden="true">미터법</span>
                </div>
            </div>
            <label htmlFor="size-finder-height">키를 입력하시면 사이즈를 계산해 드립니다.</label>
            <div className="size-dialog__input">
                <input id="size-finder-height" type="number" inputMode="decimal" min={0} step="any" placeholder={unit === "cm" ? "cm" : "in"}
                    value={value} onChange={(event) => { setValue(event.target.value); setResult(undefined); }} />
                <button type="submit" disabled={!(height > 0)}>입력하기</button>
            </div>
            {result && <div className="size-dialog__result" role="status">
                {result.size ? <>
                    <p>키 {result.height}{unit === "cm" ? "cm" : "in"}에 맞는 추천 사이즈는 <strong>{result.size}</strong>입니다.</p>
                    {sizes && !selectable && <p>이 모델에서는 {result.size} 사이즈로 시승할 수 없어요. 매장 피팅을 통해 확인해 주세요.</p>}
                    {selectable && onSelect && <button type="button" onClick={() => { onSelect(result.size!); onClose(); }}>{result.size} 사이즈 선택하기</button>}
                </> : <p>사이즈표 범위({min}–{max}{unit === "cm" ? "cm" : "in"})를 벗어났어요. 매장 피팅을 통해 확인해 주세요.</p>}
            </div>}
        </form>
    </SizeDialog>;
}
