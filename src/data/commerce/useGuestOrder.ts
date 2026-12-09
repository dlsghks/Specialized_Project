import { useEffect, useState } from "react";
import { findGuestOrder, type Order } from "../commerce";

type Lookup = { id: string; order: Order | null; error: boolean };

export function useGuestOrder(id?: string) {
    const [result, setResult] = useState<Lookup>();

    useEffect(() => {
        if (!id) return;
        let active = true;
        void findGuestOrder(id).then(
            (order) => { if (active) setResult({ id, order, error: false }); },
            () => { if (active) setResult({ id, order: null, error: true }); },
        );
        return () => { active = false; };
    }, [id]);

    const current = result?.id === id ? result : undefined;
    return { order: current?.order ?? null, error: current?.error ?? false, loading: Boolean(id && !current) };
}
