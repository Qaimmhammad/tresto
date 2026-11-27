import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ApiError } from "@/api/server-client";
import { getPlatformRestaurant } from "@/api/platform-admin/platform-admin";
import RestaurantDetailsClient from "./restaurant-details-client";

export default async function PlatformRestaurantPage({
    params,
}: {
    params: Promise<{ restaurantId: string }>;
}) {
    const { restaurantId } = await params;

    let details;

    try {
        details = await getPlatformRestaurant(restaurantId);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            notFound();
        }

        return (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">تعذر تحميل بيانات المطعم.</p>
        );
    }

    return (
        <div className="space-y-4">
            <Link href="/platform-admin" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-primary">
                <ArrowRight className="size-4" />
                العودة إلى قائمة المطاعم
            </Link>

            <RestaurantDetailsClient details={details} />
        </div>
    );
}
