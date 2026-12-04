import { useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { SortSelect } from "./SortSelect";
import type { ReviewActivity, ReviewComment } from "./reviewActivity";

// 자전거 사용후기 · 매장 체험 후기 상세가 함께 쓰는 댓글 영역과 신고 버튼
type ActivityProps = {
    activity: ReviewActivity;
    save: (next: ReviewActivity) => void;
    user: User | null | undefined;
    requestLogin: () => void;
};

// 신고는 로그인 후 한 번만 가능, 이 브라우저에 저장
export function ReportButton({ id, label, className = "rider-review-comments__action", activity, save, user, requestLogin }: ActivityProps & { id: string; label: string; className?: string }) {
    const reported = activity.reported ?? [];
    const done = reported.includes(id);
    return <button className={className} type="button" disabled={user === undefined || done} aria-label={done ? undefined : label}
        onClick={() => user ? save({ ...activity, reported: [...reported, id] }) : requestLogin()}>{done ? "신고됨" : "신고"}</button>;
}

export function ReviewComments({ examples = [], storageError, ...shared }: ActivityProps & { examples?: readonly ReviewComment[]; storageError: boolean }) {
    const { activity, save, user, requestLogin } = shared;
    const [draft, setDraft] = useState("");
    const [replyTo, setReplyTo] = useState<string | null>(null);
    const [replyDraft, setReplyDraft] = useState("");
    const [expanded, setExpanded] = useState(false);
    const [newestFirst, setNewestFirst] = useState(false);
    const entries = [...examples, ...activity.comments.slice().reverse()].sort((a, b) =>
        newestFirst ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
    const comments = entries.filter(({ parentId }) => !parentId);
    const helpfulReplies = activity.helpfulReplies ?? [];

    const submitComment = (event: FormEvent<HTMLFormElement>, parentId?: string) => {
        event.preventDefault();
        if (!user) return requestLogin();
        const body = (parentId ? replyDraft : draft).trim();
        if (!body) return;
        save({ ...activity, comments: [
            { id: crypto.randomUUID(), author: user.displayName?.trim() || "라이더", ownerId: user.uid, body, date: new Date().toISOString(), parentId },
            ...activity.comments,
        ] });
        if (parentId) {
            setReplyDraft("");
            setReplyTo(null);
        } else {
            setDraft("");
            setExpanded(true);
        }
    };

    const helpfulButton = (comment: ReviewComment) => {
        const selected = helpfulReplies.includes(comment.id);
        return <button className="rider-review-comments__action" type="button" disabled={user === undefined} aria-pressed={selected} onClick={() => {
            if (!user) return requestLogin();
            save({ ...activity, helpfulReplies: selected ? helpfulReplies.filter((id) => id !== comment.id) : [...helpfulReplies, comment.id] });
        }}>도움돼요 {(comment.helpful ?? 0) + Number(selected)}</button>;
    };

    const commentContent = (comment: ReviewComment) => <>
        <span className="rider-review-comments__avatar" aria-hidden="true" />
        <div>
            <strong>{comment.author}</strong>
            {comment.reviewAuthor && <span className="rider-review-comments__author">작성자</span>}{" "}
            <time dateTime={comment.date}>{comment.date.slice(0, 10).replaceAll("-", ".")}</time>
            <ReportButton {...shared} id={comment.id} className="rider-review-comments__action rider-review-comments__report" label={`${comment.author} 댓글 신고`} />
            <p>{comment.body}</p>
        </div>
    </>;

    return <section id="review-comments" className="rider-review-comments" aria-labelledby="review-comments-title">
        <header><h2 id="review-comments-title">댓글 <span>{entries.length}</span></h2>
            <SortSelect label="댓글 정렬" value={newestFirst ? "newest" : "oldest"} options={[{ value: "oldest", label: "오래된순" }, { value: "newest", label: "최신순" }]} onChange={(value) => setNewestFirst(value === "newest")} />
        </header>
        {/* 입력창은 항상 보이고, 로그인 전에 등록하면 로그인 안내를 띄움 */}
        <form onSubmit={submitComment}>
            <label><textarea aria-label="댓글 내용" placeholder="궁금한 점이나 라이딩 경험을 남겨 보세요." maxLength={300} rows={1} value={draft} onChange={(e) => setDraft(e.target.value)} /><span>{draft.length} / 300</span></label>
            <button className="rider-review-button rider-review-button--dark" type="submit" disabled={user === undefined || !draft.trim()}>등록</button>
        </form>
        <p className="rider-review-comments__hint" role="status">{storageError ? "브라우저에 저장하지 못했어요. 새로고침하면 변경 사항이 사라질 수 있습니다." : "로그인 후 댓글을 작성할 수 있습니다. 욕설·광고성 댓글은 사전 안내 없이 숨김 처리됩니다."}</p>
        <ul>{comments.slice(0, expanded ? undefined : 3).map((comment) => {
            const replies = entries.filter(({ parentId }) => parentId === comment.id);
            return <li key={comment.id}>
                {commentContent(comment)}
                <div className="rider-review-comments__thread">
                    <div className="rider-review-comments__actions">
                        <button className="rider-review-comments__action" type="button" disabled={user === undefined}
                            aria-expanded={replyTo === comment.id} onClick={() => {
                                if (!user) return requestLogin();
                                setReplyTo(replyTo === comment.id ? null : comment.id);
                                setReplyDraft("");
                            }}>답글</button>
                        {helpfulButton(comment)}
                    </div>
                    {replyTo === comment.id && user && <form onSubmit={(event) => submitComment(event, comment.id)}>
                        <label><textarea aria-label="답글 내용" placeholder="답글을 남겨 보세요." maxLength={300}
                            rows={2} value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} /></label>
                        <button className="rider-review-button rider-review-button--dark" type="submit" disabled={!replyDraft.trim()}>답글 등록</button>
                    </form>}
                    {replies.length > 0 && <ul aria-label="답글">{replies.map((reply) => <li key={reply.id}>
                        {commentContent(reply)}
                        <div className="rider-review-comments__thread">{helpfulButton(reply)}</div>
                    </li>)}</ul>}
                </div>
            </li>;
        })}</ul>
        {comments.length > 3 && <button className="rider-review-button rider-review-button--dark rider-review-comments__more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "댓글 접기" : "댓글 더 보기"}</button>}
    </section>;
}
