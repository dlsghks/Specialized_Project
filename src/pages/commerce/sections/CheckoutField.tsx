import { cloneElement, type InputHTMLAttributes, type ReactElement } from "react";

export function CheckoutField({ name, label, error, children }: {
    name: string;
    label: string;
    error?: { field: string; message: string } | null;
    children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
}) {
    const message = error?.field === name ? error.message : undefined;
    const errorId = `checkout-${name}-error`;
    return <label className="order-field">
        {label}
        {cloneElement(children, { name, "aria-invalid": message ? true : undefined, "aria-describedby": message ? errorId : undefined })}
        {message && <span className="order-field-error" id={errorId} role="alert">{message}</span>}
    </label>;
}
