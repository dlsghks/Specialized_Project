import { useState } from "react";
import { Link } from "react-router-dom";
import { footerGroups, footerLegalPages } from "../data/footerPages";
import "../styles/components/Footer.scss";

const icons = `${import.meta.env.BASE_URL}images/icons/`;
const footerAssets = `${import.meta.env.BASE_URL}images/footer/`;
const socials = [
    { label: "Instagram", icon: "instagram.svg", url: "https://www.instagram.com/iamspecialized/" },
    { label: "Facebook", icon: "facebook.svg", url: "https://www.facebook.com/specializedbicycles/" },
    { label: "YouTube", icon: "youtube.svg", url: "https://www.youtube.com/@specializedbicycles" },
    { label: "TikTok", icon: "../footer/6ea29.svg", url: "https://www.tiktok.com/@specializedbicycles" },
];

export const Footer = () => {
    const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

    return (
        <footer className="site-footer">
            <Link className="site-footer__logo" to="/" aria-label="Specialized 홈" style={{ maskImage: `url("${import.meta.env.BASE_URL}images/footer/66eb3.png")` }} />
            <div className="site-footer__columns">
                <section aria-labelledby="footer-newsletter">
                    <h2 id="footer-newsletter">뉴스레터</h2>
                    <form className="site-footer__form" onSubmit={(event) => {
                        event.preventDefault();
                        setNewsletterSubmitted(true);
                    }}>
                        <input type="email" aria-label="이메일 주소" placeholder="E-mail 주소" required />
                        <button type="submit" aria-label="뉴스레터 구독"><img src={`${footerAssets}b6d18.svg`} alt="" /></button>
                    </form>
                    <p className="site-footer__muted" role="status">
                        {newsletterSubmitted ? "뉴스레터 구독 기능은 준비 중이에요." : <>이메일 주소를 제출하시면 <Link to="/info/terms">이용약관</Link>에 동의하시는 것으로 간주됩니다.</>}
                    </p>

                    <h3 className="site-footer__app-heading">스페셜라이즈드 앱</h3>
                    <div className="site-footer__actions site-footer__stores">
                        <a href="https://apps.apple.com/kr/search?term=Specialized">
                            <img src={`${footerAssets}e506d.png`} alt="" width={18} height={18} /> App Store
                        </a>
                        <a href="https://play.google.com/store/search?q=Specialized&c=apps">
                            <img src={`${footerAssets}8dd9b.png`} alt="" width={18} height={18} /> Google Play
                        </a>
                    </div>
                    <div className="site-footer__actions site-footer__socials">
                        {socials.map(({ label, icon, url }) => (
                            <a key={label} href={url} aria-label={label}>
                                <img src={`${icons}${icon}`} alt="" />
                            </a>
                        ))}
                        <Link className="site-footer__feedback" to="/support"><img src={`${footerAssets}1bcc6.svg`} alt="" /> Feedback</Link>
                    </div>
                </section>
                {footerGroups.map(({ title, label, pages }) => (
                    <nav key={title} aria-label={label}>
                        <h3>{title}</h3>
                        <ul>
                            {title === "Support" && <li><Link to="/guest-orders">비회원 주문조회</Link></li>}
                            {pages.map(({ title, slug }) => (
                                <li key={slug}><Link to={`/info/${slug}`}>{title}</Link></li>
                            ))}
                        </ul>
                    </nav>
                ))}
            </div>
            <p className="site-footer__muted site-footer__credits">
                <Link to="/info/business">사업자 정보 (상호 · 대표자 · 사업장 주소 · 연락처 · 사업자등록번호 · 통신판매업신고번호)</Link>
                {" · © 1996-2026 Specialized Bicycle Components, Inc. All Rights Reserved."}
            </p>
            <div className="site-footer__bottom">
                <span className="site-footer__region">
                    <img src={`${footerAssets}63b3a.svg`} alt="" />
                    대한민국
                </span>
                <nav className="site-footer__legal" aria-label="약관 및 사업자 정보">
                    {footerLegalPages.map(({ slug, title }) => (
                        <Link key={slug} to={`/info/${slug}`}>{title}</Link>
                    ))}
                </nav>
            </div>
        </footer>
    );
};
