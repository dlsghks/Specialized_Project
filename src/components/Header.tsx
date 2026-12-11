import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { UserRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { SiteNavigation, type NavigationScreen } from "./SiteNavigation";
import { HeaderSearch } from "./HeaderSearch";
import { readAccountList, subscribeAccountActivity } from "../data/accountActivity";
import { useShop } from "../data/commerce";

const iconDirectory = `${import.meta.env.BASE_URL}images/icons/`;

export const Header = () => {
    const { pathname, search, hash, state } = useLocation();
    const loginState = { returnTo: pathname + search + hash, returnState: state };
    const { cart } = useShop();
    const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
    const [uid, setUid] = useState<string | null>(null);
    const signedIn = uid !== null;
    const avatar = useSyncExternalStore(subscribeAccountActivity, () => uid ? readAccountList(uid, "profile")[0]?.image : undefined);
    const [failedAvatar, setFailedAvatar] = useState<string>();
    const visibleAvatar = avatar && avatar !== failedAvatar ? avatar : undefined;

    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        void import("../firebase/firebase").then(({ auth }) => {
            if (active) unsubscribe = auth.onAuthStateChanged((user) => setUid(user?.uid ?? null), () => setUid(null));
        }).catch(() => { if (active) setUid(null); });
        return () => { active = false; unsubscribe?.(); };
    }, []);

    const [menuOpen, setMenuOpen] = useState(false);
    const [screen, setScreen] = useState<NavigationScreen>("main");
    const menu = useRef<HTMLDialogElement>(null);
    const closeMenu = () => {
        const dialog = menu.current;
        if (!dialog?.open || dialog.dataset.closing) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            dialog.close();
            return;
        }

        const position = getComputedStyle(dialog).transform;
        dialog.dataset.closing = "true";
        const animation = dialog.animate(
            [{ transform: position }, { transform: "translateX(-100%)" }],
            { duration: 240, easing: "ease-in", fill: "forwards" },
        );
        const finish = () => {
            dialog.close();
            animation.cancel();
            delete dialog.dataset.closing;
        };
        void animation.finished.then(finish, finish);
    };

    // 검색 팝업 헤더에도 같은 메뉴·장바구니·마이페이지 버튼을 그대로 보여준다.
    const menuButton = (
        <button className="header-icon" type="button" aria-label="메뉴"
            aria-controls="site-navigation" aria-expanded={menuOpen}
            aria-haspopup="dialog" onClick={() => {
                menu.current?.showModal();
                setMenuOpen(true);
            }}>
            <img src={`${iconDirectory}menu.png`} alt="" width={24} height={24} />
        </button>
    );
    const accountLinks = <>
        <Link className="header-icon header-cart" to="/cart" aria-label={`장바구니 ${cartCount}개`} onClick={closeMenu}>
            <img src={`${iconDirectory}cart.png`} alt="" width={24} height={24} />
            {cartCount > 0 && <span className="header-cart__count" aria-hidden="true">{cartCount > 9 ? "9+" : cartCount}</span>}
        </Link>
        <div className={signedIn ? "header-member" : "header-guest"}>
            <Link className="header-icon header-account" to={signedIn ? "/mypage" : "/login"} state={signedIn ? undefined : loginState}
                aria-label={signedIn ? "마이페이지 · 로그인 상태" : "로그인"} title={signedIn ? "로그인됨 · 마이페이지" : undefined}
                data-signed-in={signedIn} onClick={closeMenu}>
                {signedIn ? <span className="header-account__avatar" aria-hidden="true">
                    {visibleAvatar ? <img src={visibleAvatar} alt="" onError={() => setFailedAvatar(visibleAvatar)} /> : <UserRound size={22} />}
                </span> :
                    <span className="header-account__login">로그인</span>}
            </Link>
            {!signedIn && <nav className="header-guest__menu" aria-label="비회원 메뉴">
                <Link to="/login" state={loginState} onClick={closeMenu}>로그인</Link>
                <Link to="/signup" state={loginState} onClick={closeMenu}>회원가입</Link>
                <Link to="/guest-orders" onClick={closeMenu}>비회원 주문 조회</Link>
            </nav>}
        </div>
    </>;

    return (
        <header className="site-header">
            {menuButton}

            <Link to="/" className="logo" onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                closeMenu();
                window.scrollTo({ top: 0, left: 0, behavior: "instant" });
            }}>
                <img src={`${import.meta.env.BASE_URL}images/specialized-logo.svg`} alt="Specialized 홈" width={193} height={20} />
            </Link>

            <dialog ref={menu} id="site-navigation" className="site-navigation" data-screen={screen} aria-label="주 메뉴"
                onClose={() => { setMenuOpen(false); setScreen("main"); }} onCancel={(event) => {
                    event.preventDefault();
                    closeMenu();
                }} onClick={(event) => {
                    if (event.target !== event.currentTarget) return;
                    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
                    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeMenu();
                }}>
                <SiteNavigation screen={screen} open={menuOpen} close={closeMenu} changeScreen={(next) => {
                    setScreen(next);
                    menu.current?.scrollTo(0, 0);
                }} />
            </dialog>

            <div className="header-menu">
                <HeaderSearch icon={`${iconDirectory}search.png`} menuButton={menuButton} accountLinks={accountLinks} />
                {accountLinks}
            </div>
        </header>
    );
};
