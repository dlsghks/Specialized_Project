import { useEffect, useState } from "react";
import { getAccountUser, readAccountList, type AccountEntry } from "./accountActivity";

async function bookingCollection(uid: string) {
    const [{ db }, fs] = await Promise.all([import("../firebase/firebase"), import("firebase/firestore")]);
    return { fs, db, ref: fs.collection(db, "memberCommerce", uid, "bookings") };
}

export async function saveAccountBooking(uid: string, entry: AccountEntry) {
    if ((await getAccountUser())?.uid !== uid) throw new Error("Account changed");
    const { fs, db, ref } = await bookingCollection(uid);
    const booking = fs.doc(ref, entry.id);
    await fs.runTransaction(db, async (transaction) => {
        const current = await transaction.get(booking);
        if (!current.exists()) transaction.set(booking, entry);
        else if (entry.status === "취소") transaction.update(booking, { status: "취소" });
    });
}

export function useAccountBookings(uid: string) {
    const [legacy] = useState(() => readAccountList(uid, "bookings"));
    const [remote, setRemote] = useState<AccountEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        const failed = () => {
            if (active) { setError(true); setLoading(false); }
        };
        void bookingCollection(uid).then(({ fs, db, ref }) => {
            if (!active) return;
            unsubscribe = fs.onSnapshot(ref, (snapshot) => {
                if (!active) return;
                setRemote(snapshot.docs.flatMap((doc) => {
                    const data = doc.data();
                    return typeof data.title === "string" ? [{ ...data, title: data.title, id: doc.id }] : [];
                }));
                setLoading(false);
            }, failed);
            for (const entry of legacy) {
                if (!entry.id || entry.id.includes("/")) continue;
                const booking = fs.doc(ref, entry.id);
                void fs.runTransaction(db, async (transaction) => {
                    if (!active) return;
                    if (!(await transaction.get(booking)).exists()) transaction.set(booking, entry);
                }).catch(() => { /* Keep legacy reservations available on this browser. */ });
            }
        }).catch(failed);
        return () => { active = false; unsubscribe?.(); };
    }, [uid, legacy]);

    const bookings = [...new Map([...legacy, ...remote].map((entry) => [entry.id, entry])).values()]
        .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
    return { bookings, loading, error };
}
