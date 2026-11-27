import type { ReactNode } from "react";
import BottomNavigation from "../components/bottom-navigation";
import { getCurrentUser } from "@/app/api/auth/user";
import { redirect } from "next/navigation";
import Header from "../components/header";
import StoreSlug from "../components/store-slug";
import SubscriptionProvider from "./subscription/subscription-provider";
import SubscriptionBanner from "./subscription/subscription-banner";

type DashboardLayoutProps = {
    children: ReactNode;
};

export default async function DashboardLayout({
    children,
}: DashboardLayoutProps) {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/login");
    }

    const restaurant = user.restaurant;

    const content = (
        <div className="min-h-screen">
            <StoreSlug slug={user.slug}></StoreSlug>
            <Header></Header>
            <SubscriptionBanner />
            <main className="pb-20">
                {children}
            </main>

            <BottomNavigation />
        </div>
    );

    if (!restaurant) {
        return content;
    }

    // Plan limits come from the backend (restaurant.plan_features); nothing is hard-coded here.
    return (
        <SubscriptionProvider
            subscriptionType={restaurant.subscription_type}
            features={restaurant.plan_features}
            usage={user.plan_usage ?? { meals: 0, branches: 0 }}
            restaurantName={restaurant.name}
        >
            {content}
        </SubscriptionProvider>
    );
}
