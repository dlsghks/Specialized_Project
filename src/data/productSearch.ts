import { products } from "./products";
import type { Product } from "./productTypes";

const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase();

export const popularSearches = ["Tarmac SL9", "Turbo Levo", "Diverge", "Roubaix", "Stumpjumper", "헬멧", "Turbo Vado", "Allez", "타이어", "S-Works 슈즈"];

const searchText = (product: Product) =>
    normalize([product.name, product.category, product.model, product.detail, product.group].join(" "));

export function matchesProductSearch(product: Product, query: string) {
    const text = searchText(product);
    return normalize(query).split(/\s+/).every((term) => text.includes(term));
}

const modelNames = [...new Set(["Tarmac", "Aethos", "Allez", "Crux", "Diverge", "Roubaix", "Stumpjumper", "Levo", "Vado",
    ...products.flatMap(({ model }) => model ? [model] : []),
])];

function isOneEditApart(left: string, right: string) {
    if (Math.abs(left.length - right.length) > 1) return false;
    let index = 0;
    while (index < left.length && left[index] === right[index]) index++;
    const a = left.slice(index);
    const b = right.slice(index);
    if (a.length !== b.length) return a.length > b.length ? a.slice(1) === b : b.slice(1) === a;
    return a.slice(1) === b.slice(1) || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2));
}

export function findProducts(query: string, catalog: readonly Product[] = products) {
    const term = query.trim();
    const direct = catalog.filter((product) => matchesProductSearch(product, term));
    if (!term || direct.length) return { products: direct, correction: null };

    const words = term.split(/\s+/);
    for (const [index, word] of words.entries()) {
        if (word.length < 4) continue;
        const candidates = modelNames.filter((name) => isOneEditApart(normalize(word), normalize(name)));
        if (candidates.length !== 1) continue;
        const corrected = words.map((value, position) => position === index ? candidates[0] : value).join(" ");
        const matches = catalog.filter((product) => matchesProductSearch(product, corrected));
        if (matches.length) return { products: matches, correction: corrected };
    }
    return { products: direct, correction: null };
}
