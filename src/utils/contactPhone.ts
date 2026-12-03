export function phoneDigits(value: string) {
    return value.replace(/\D/g, "");
}

export function formatContactPhone(value: string) {
    const digits = phoneDigits(value).slice(0, 11);
    const prefixLength = digits.startsWith("02") ? 2 : 3;
    const middleLength = digits.length >= prefixLength + 8 ? 4 : 3;
    const secondSeparator = prefixLength + middleLength;
    return [
        digits.slice(0, prefixLength),
        digits.slice(prefixLength, secondSeparator),
        digits.slice(secondSeparator),
    ].filter(Boolean).join("-");
}

export function isContactPhone(value: string) {
    const digits = phoneDigits(value);
    return digits.startsWith("02") ? digits.length >= 9 && digits.length <= 10 : digits.length >= 10 && digits.length <= 11;
}
