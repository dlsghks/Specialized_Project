import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import "../../styles/components/community/SortSelect.scss";

type Option = { value: string; label: string };
type Props = { label: string; value: string; options: readonly Option[]; onChange: (value: string) => void };

// 커뮤니티 목록 정렬 드롭다운 (기본 select 대신 시안 모양의 목록 상자)
export function SortSelect({ label, value, options, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const listId = useId();
    const current = options.find((option) => option.value === value) ?? options[0];

    useEffect(() => {
        if (!open) return;
        const closeOutside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
        document.addEventListener("pointerdown", closeOutside);
        root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, [open]);

    const close = () => { setOpen(false); trigger.current?.focus(); };
    const choose = (next: string) => { if (next !== value) onChange(next); close(); };
    const moveFocus = (event: KeyboardEvent<HTMLUListElement>) => {
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
        } else if (event.key === "Escape") close();
        else if (event.key === "Tab") setOpen(false);
    };

    return <div className="sort-select" ref={root}>
        <button ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
            aria-label={`${label}: ${current.label}`} onClick={() => setOpen(!open)}>
            {current.label}<ChevronDown size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
        </button>
        {open && <ul id={listId} role="listbox" aria-label={label} onKeyDown={moveFocus}>
            {options.map((option) => <li key={option.value} role="option" tabIndex={-1} aria-selected={option.value === value}
                onClick={() => choose(option.value)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(option.value); } }}>
                {option.label}
                {option.value === value && <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.75 9 7.5 12.75 15 5.25" stroke="currentColor" strokeWidth="2.2" /></svg>}
            </li>)}
        </ul>}
    </div>;
}
