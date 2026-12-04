// 후기 상세의 도움돼요 · 댓글 · 신고 기록 (이 브라우저에 저장)
export type ReviewComment = { id: string; author: string; body: string; date: string; ownerId?: string; parentId?: string; reviewAuthor?: boolean; helpful?: number };
// helpfulReplies: 도움돼요를 누른 댓글·답글 id, reported: 신고한 후기("review")·댓글 id
export type ReviewActivity = { helpful: boolean; comments: ReviewComment[]; helpfulReplies?: string[]; reported?: string[] };

export function readActivity(key: string): ReviewActivity {
    try {
        const value = JSON.parse(localStorage.getItem(key) ?? "null");
        if (typeof value?.helpful === "boolean" && Array.isArray(value.comments)) return value;
    } catch { /* The review is still usable without browser storage. */ }
    return { helpful: false, comments: [] };
}
