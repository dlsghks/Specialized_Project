import type { ChangeEvent, ComponentPropsWithoutRef } from "react";

import { formatContactPhone, phoneDigits } from "../../utils/contactPhone";

type Props = Omit<ComponentPropsWithoutRef<"input">, "type" | "inputMode" | "onChange"> & {
    onValueChange?: (value: string) => void;
};

export function PhoneInput({ value, defaultValue, onValueChange, ...props }: Props) {
    function change(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const raw = input.value;
        const caret = input.selectionStart ?? raw.length;
        const digitsBeforeCaret = phoneDigits(raw.slice(0, caret)).length;
        const formatted = formatContactPhone(raw);
        if (formatted !== raw) {
            input.value = formatted;
            let position = 0;
            let digits = 0;
            while (position < formatted.length && digits < digitsBeforeCaret) {
                if (formatted[position] !== "-") digits += 1;
                position += 1;
            }
            const nextCaret = caret === raw.length ? formatted.length : position;
            input.setSelectionRange(nextCaret, nextCaret);
        }
        onValueChange?.(formatted);
    }

    return <input {...props} type="tel" inputMode="numeric"
        value={typeof value === "string" ? formatContactPhone(value) : value}
        defaultValue={typeof defaultValue === "string" ? formatContactPhone(defaultValue) : defaultValue}
        onChange={change} />;
}
