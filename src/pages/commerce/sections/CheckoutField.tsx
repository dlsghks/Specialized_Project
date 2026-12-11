import { cloneElement, type InputHTMLAttributes, type ReactElement } from "react";

export function CheckoutField({ name, label, error, children }: {
    name: string;
    label: string;
    error?: { field: string; message: string } | null;
    children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
}) {
    const message = error?.field === name ? error.message : undefined;
    const errorId = `checkout-${name}-error`;
    // "이름 *"처럼 끝에 붙은 *는 빨간 필수 표시로 따로 그린다
    const required = label.endsWith(" *");
    return <label className="order-field">
        <span className="order-field__label">{required ? label.slice(0, -2) : label}{required && <span className="order-field__required" aria-hidden="true">*</span>}</span>
        {cloneElement(children, { name, "aria-invalid": message ? true : undefined, "aria-describedby": message ? errorId : undefined })}
        {message && <span className="order-field-error" id={errorId} role="alert">{message}</span>}
    </label>;
}
