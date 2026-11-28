import type { Metadata } from "next";

// Every page under /r/[restaurantSlug] (menu, meal, checkout) uses the restaurant's slug as its title.
export async function generateMetadata({
    params,
}: LayoutProps<"/r/[restaurantSlug]">): Promise<Metadata> {
    const { restaurantSlug } = await params;

    return {
        title: decodeURIComponent(restaurantSlug),
    };
}

export default function RestaurantLayout({
    children,
}: LayoutProps<"/r/[restaurantSlug]">) {
    return children;
}
