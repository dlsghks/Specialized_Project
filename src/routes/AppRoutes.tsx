import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { Layout } from "../layouts/Layout";

import { Home } from "../pages/home/Home";
import { BikeFinder } from "../pages/bike-finder/BikeFinder";
import { Customize, CustomizeStart } from "../pages/customize/Customize";
import { Compare } from "../pages/catalog/Compare";
import { Cart } from "../pages/commerce/Cart";
import { Checkout } from "../pages/commerce/Checkout";
import { OrderComplete } from "../pages/commerce/OrderComplete";
import { Login } from "../pages/account/Login";
import { Signup } from "../pages/account/Signup";
import { AccountWithdrawn, MyPage } from "../pages/account/MyPage";
import { GuestOrderLookup } from "../pages/commerce/GuestOrderLookup";
import { OrderDetail } from "../pages/commerce/OrderDetail";
import { Support } from "../pages/support/Support";
import { TestRideReservation } from "../pages/dealers/TestRideReservation";
import { CustomizeIntro } from "../pages/customize/CustomizeIntro";
import { FooterPage } from "../pages/support/FooterPage";
import { NotFound } from "../pages/errors/NotFound";

const Products = lazy(async () => ({ default: (await import("../pages/catalog/Products")).Products }));
const ProductDetail = lazy(async () => ({ default: (await import("../pages/catalog/ProductDetail")).ProductDetail }));
const Dealers = lazy(async () => ({ default: (await import("../pages/dealers/Dealers")).Dealers }));
const Community = lazy(async () => ({ default: (await import("../pages/community/Community")).Community }));
const RiderReviewDetail = lazy(async () => ({ default: (await import("../pages/community/RiderReviewDetail")).RiderReviewDetail }));
const ReviewWrite = lazy(async () => ({ default: (await import("../pages/community/ReviewWrite")).ReviewWrite }));
const StoreReviewDetail = lazy(async () => ({ default: (await import("../pages/community/StoreReviewDetail")).StoreReviewDetail }));
const CommunityDetail = lazy(async () => ({ default: (await import("../pages/community/CommunityDetail")).CommunityDetail }));

export const AppRoutes = () => {
    return (
        <Routes>
            <Route path="bike-finder" element={<BikeFinder />} />
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="products" element={<Products />} />
                <Route path="products/:id" element={<ProductDetail />} />
                <Route path="customize" element={<CustomizeStart />} />
                <Route path="customize/intro" element={<CustomizeIntro />} />
                <Route path="customize/:id" element={<Customize />} />
                <Route path="community">
                    <Route index element={<Community />} />
                    <Route path="reviews/write" element={<ReviewWrite kind="bike" />} />
                    <Route path="store-reviews/write" element={<ReviewWrite kind="store" />} />
                    <Route path="store-reviews/:id" element={<StoreReviewDetail />} />
                    <Route path="reviews/:id" element={<RiderReviewDetail />} />
                    <Route path="stories/:id" element={<CommunityDetail kind="story" />} />
                    <Route path=":id" element={<CommunityDetail />} />
                </Route>
                <Route path="dealers" element={<Dealers />} />
                <Route path="dealers/reserve" element={<TestRideReservation />} />
                <Route path="compare" element={<Compare />} />
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="guest-orders" element={<GuestOrderLookup />} />
                <Route path="guest-orders/:id" element={<OrderDetail guest />} />
                <Route path="order-complete" element={<OrderComplete />} />
                <Route path="mypage" element={<MyPage />} />
                <Route path="mypage/withdrawn" element={<AccountWithdrawn />} />
                <Route path="mypage/orders/:id" element={<OrderDetail />} />
                <Route path="support" element={<Support />} />
                <Route path="info/:slug" element={<FooterPage />} />
                <Route path="*" element={<NotFound />} />
            </Route>
        </Routes>
    );
};
