import { useLayoutEffect, useRef } from "react";
import { useLocation, useParams } from "react-router-dom";
import { AthleteProfile } from "../../components/community/AthleteProfile";
import { CommunityArticle } from "../../components/community/CommunityArticle";
import { athleteGroups, communityGuides } from "../../data/community";
import { communityStories, storySearch } from "../../data/communityStories";
import { NotFound } from "../errors/NotFound";
import "../../styles/pages/Community.scss";
import "../../styles/pages/CommunityDetail.scss";

export function CommunityDetail({ kind }: { kind?: "story" }) {
    const { id } = useParams();
    const { state, hash, key, pathname } = useLocation();
    const previousPath = useRef<string>(undefined);
    const group = kind === "story" ? undefined : athleteGroups.find(({ athletes }) => athletes.some((athlete) => athlete.id === id));
    const athlete = group?.athletes.find((entry) => entry.id === id);
    const story = kind === "story" ? communityStories.find((entry) => entry.id === id) : undefined;
    const guide = kind === "story" ? undefined : communityGuides.find((entry) => entry.id === id);
    const storyList = state?.storyList;
    const returnToStories = typeof storyList === "string" && storyList.startsWith("?tab=stories") ? storyList : storySearch();

    useLayoutEffect(() => {
        const samePage = previousPath.current === pathname;
        previousPath.current = pathname;
        const section = hash ? document.getElementById(hash.slice(1)) : null;
        if (section) {
            const smooth = samePage && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            section.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "instant" });
        } else if (!hash) {
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        }
    }, [pathname, hash, key]);

    if (athlete && group) return <AthleteProfile key={athlete.id} athlete={athlete} group={group} />;
    if (story) return <CommunityArticle key={story.id} entry={story} returnToStories={returnToStories} />;
    if (guide) {
        const entry = { ...guide, tags: [], date: "date" in guide ? guide.date : null };
        return <CommunityArticle key={guide.id} entry={entry} guideCategory={guide.category} returnToStories={returnToStories} />;
    }
    return <NotFound />;
}
