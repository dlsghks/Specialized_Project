import { Suspense, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useMatch } from "react-router-dom";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { PageLoading } from "../components/ui/PageLoading";

export const Layout = () => {
    const { pathname, search, hash } = useLocation();
    const isHome = useMatch("/") !== null;
    const isCommunityList = pathname.replace(/\/$/, "") === "/community";
    const pageSearch = isCommunityList ? "" : search;
    const pageHash = isCommunityList ? "" : hash;
    const layoutRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        // Section links let the destination page scroll to its requested anchor.
        if (!isCommunityList && !pageHash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname, pageSearch, pageHash, isCommunityList]);

    useLayoutEffect(() => {
        if (!isHome) return;

        const layout = layoutRef.current;
        const header = layout?.querySelector(".site-header");
        const hero = layout?.querySelector(".home-hero");
        if (!layout || !header || !hero) return;

        const headerBottom = header.getBoundingClientRect().bottom;
        const updateHeader = () => layout.toggleAttribute("data-over-hero", hero.getBoundingClientRect().bottom >= headerBottom);
        const observer = new IntersectionObserver(updateHeader, { rootMargin: `-${headerBottom}px 0px 0px` });

        updateHeader();
        observer.observe(hero);
        return () => {
            observer.disconnect();
            layout.removeAttribute("data-over-hero");
        };
    }, [isHome]);


    return (
        <div ref={layoutRef} className={isHome ? "layout layout--home" : "layout"}>
            <Header />

            <main className="main-content">
                <Suspense fallback={<PageLoading />}>
                    <Outlet />
                </Suspense>
            </main>

            <Footer />
        </div>
    );
};
