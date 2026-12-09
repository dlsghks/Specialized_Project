import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { AccountEntry } from "../../../data/accountActivity";
import { accountFields } from "../../../data/accountSections";
import { getRiderReviews, riderReviewImage, riderReviewPath, removeRiderReview } from "../../../data/riderReviews";
import { getStoreReviews, storeReviewPath, removeStoreReview } from "../../../data/storeReviews";
import { ownReviewComments, removeOwnComment } from "../../../data/accountComments";
import { Empty, Photo } from "./SectionUI";
import { shortDate, sortItems } from "./sectionNavigation";
import type { Action, ConfirmRemove, EditEntry, RenderTabs } from "./sectionTypes";

export function ActivitySection({ filter, uid, oldest, inquiries, tabs, sortControl, edit, confirmRemove, setAction, report }: {
    filter: string; uid: string; oldest: boolean; inquiries: AccountEntry[]; tabs: RenderTabs; sortControl: ReactNode;
    edit: EditEntry; confirmRemove: ConfirmRemove; setAction: (action: Action) => void; report: (message: string) => void;
}) {
    const tab = filter === "전체" ? "리뷰" : filter;
    const reviews = [
        ...getRiderReviews().filter((r) => r.ownerId === uid).map((r) => ({ ...r, href: riderReviewPath(r.id), kind: "bike" as const })),
        ...getStoreReviews().filter((r) => r.ownerId === uid).map((r) => ({ ...r, href: storeReviewPath(r.id), kind: "store" as const })),
    ];
    const entries = tab === "댓글/답글" ? sortItems(ownReviewComments(uid), oldest) : sortItems(inquiries, oldest);
    return <><div className="my-account__list-toolbar">{tabs(["리뷰", "댓글/답글", "문의"], tab)}{sortControl}</div>
        {tab === "리뷰" ? reviews.length ? <div className="my-account__cards">{sortItems(reviews, oldest).map((review) => <article key={review.id}>
            <Link to={review.href}><Photo image={riderReviewImage(review.image)} title={review.title} /><h3>{review.title}</h3></Link>
            <p>{shortDate(review.date)}</p><button className="my-account__button" type="button" onClick={() => setAction({ title: "리뷰를 삭제할까요?", text: review.title, danger: true,
                run: () => { (review.kind === "bike" ? removeRiderReview : removeStoreReview)(review.id, uid); report("리뷰를 삭제했어요."); } })}>삭제</button>
        </article>)}</div> : <Empty message="작성한 리뷰가 없어요." to="/community" label="커뮤니티로 이동" /> :
            <>{tab === "문의" && <button className="my-account__button" type="button" onClick={() => edit("문의 기록 추가", "inquiries", accountFields.inquiry)}>문의 기록 추가</button>}
                {entries.length ? <div className="my-account__rows">{entries.map((entry) => <div className="my-account__text-row" key={entry.id}>
                    <div><h3>{entry.href ? <Link to={entry.href}>{entry.title}</Link> : entry.title}</h3><p>{entry.details || entry.fields?.["문의 내용"]}</p><time>{shortDate(entry.date)}</time></div>
                    <button className="my-account__button" type="button" onClick={() => tab === "문의" ? confirmRemove("inquiries", entry) :
                        setAction({ title: "댓글을 삭제할까요?", text: entry.title, danger: true, run: () => { removeOwnComment(uid, entry); report("댓글을 삭제했어요."); } })}>삭제</button>
                </div>)}</div> : <Empty message={tab === "문의" ? "이 브라우저에 저장한 문의 기록이 없어요." : "작성한 댓글이나 답글이 없어요."} />}</>}
    </>;
}
