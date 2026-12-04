import type { AccountEntry } from "./accountActivity";
import { riderReviewPath } from "./riderReviews";
import { storeReviewPath } from "./storeReviews";

type Comment = { id: string; ownerId?: string; parentId?: string; body: string; date: string };
const pattern = /^(rider-review|store-review-activity):([a-zA-Z0-9-]+)$/;

function readActivity(key: string): { comments?: Comment[] } {
    try { return JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}; }
    catch { return {}; }
}

export function ownReviewComments(uid: string): AccountEntry[] {
    return Object.keys(localStorage).flatMap((key) => {
        const match = key.match(pattern);
        if (!match) return [];
        const { comments } = readActivity(key);
        if (!Array.isArray(comments)) return [];
        const href = match[1] === "rider-review" ? riderReviewPath(match[2]) : storeReviewPath(match[2]);
        return comments.filter((comment) => comment.ownerId === uid).map((comment) => ({
            id: `${key}:${comment.id}`, title: comment.parentId ? "답글" : "댓글", date: comment.date,
            details: comment.body, href: href + "#review-comments", fields: { key, commentId: comment.id },
        }));
    });
}

export function removeOwnComment(uid: string, entry: AccountEntry) {
    const { key, commentId } = entry.fields ?? {};
    if (!key || !pattern.test(key)) return;
    const activity = readActivity(key);
    if (!Array.isArray(activity.comments) || !activity.comments.some((c) => c.id === commentId && c.ownerId === uid)) return;
    const comments = activity.comments.filter((comment) => comment.id !== commentId).map((comment) =>
        comment.parentId === commentId ? { ...comment, parentId: undefined } : comment);
    localStorage.setItem(key, JSON.stringify({ ...activity, comments }));
}
