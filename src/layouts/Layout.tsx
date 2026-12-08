import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation, useMatch } from "react-router-dom";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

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

    const [showTop, setShowTop] = useState(false);

    useEffect(() => {
        const update = () => setShowTop(window.scrollY > 400);
        update();
        window.addEventListener("scroll", update, { passive: true });
        return () => window.removeEventListener("scroll", update);
    }, []);

    return (
        <div ref={layoutRef} className={isHome ? "layout layout--home" : "layout"}>
            <Header />

            <main className="main-content">
                <Outlet />
            </main>

            <Footer />
            {showTop && <button className="site-scroll-top" type="button" aria-label="맨 위로 이동" title="맨 위로 이동"
                onClick={() => window.scrollTo({
                    top: 0,
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
                })}><img src={`${import.meta.env.BASE_URL}images/icons/scroll-top.png`} alt="" width={80} height={80} /></button>}
        </div>
    );
};
