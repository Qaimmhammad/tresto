import { BASE_API_URL } from "../../../constants";

export type FeaturedRestaurant = {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
};

/**
 * Public, most-ordered-first list of restaurants for the landing page marquee.
 * Cached for 5 minutes; returns an empty list if the API is unreachable so the page still renders.
 */
export default async function getFeaturedRestaurants(): Promise<FeaturedRestaurant[]> {
    try {
        const response = await fetch(`${BASE_API_URL}/restaurants/featured`, {
            headers: { Accept: "application/json" },
            next: { revalidate: 300 },
        });

        if (!response.ok) {
            return [];
        }

        return (await response.json()) as FeaturedRestaurant[];
    } catch {
        return [];
    }
}
