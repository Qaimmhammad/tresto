import type { ReactNode } from "react";
import { getCurrentUser } from "@/app/api/auth/user";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/admin-shell";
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
        <AdminShell>
            <StoreSlug slug={user.slug}></StoreSlug>
            <SubscriptionBanner />
            {children}
        </AdminShell>
    );

    if (!restaurant) {
        return content;
    }

    // Plan limits come from the backend (restaurant.plan_features); nothing is hard-coded here.
    return (
        <SubscriptionProvider
            subscriptionType={restaurant.subscription?.current_plan ?? restaurant.subscription_type}
            subscription={restaurant.subscription ?? null}
            features={restaurant.plan_features}
            usage={user.plan_usage ?? { meals: 0, branches: 0 }}
            restaurantName={restaurant.name}
        >
            {content}
        </SubscriptionProvider>
    );
}
