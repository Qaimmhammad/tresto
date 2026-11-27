import Link from "next/link";
import { QrCode } from "lucide-react";
import getRestaurantBySlug from "@/api/restaurant/get-restaurant-by-slug";
import PublicMenuClient from "@/app/r/[restaurantSlug]/public-menu-client";
import { resolveTableAction } from "./resolve-table-action";

type Props = {
    params: Promise<{
        tableUlid: string;
    }>;
};

export default async function TablePage({ params }: Props) {
    const { tableUlid } = await params;

    const table = await resolveTableAction(tableUlid);

    const data = await getRestaurantBySlug(
        table.restaurant_slug
    );

    // QR (dine-in) ordering is off when the restaurant's plan has no tables or it only delivers
    // (cloud kitchens). The backend refuses dine-in orders in both cases too.
    const allowedOrderTypes = data.restaurant.allowed_order_types ?? [];

    if (!allowedOrderTypes.includes("dine_in")) {
        const deliveryOnly = allowedOrderTypes.length === 1 && allowedOrderTypes[0] === "delivery";

        return (
            <main dir="rtl" className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
                <div className="w-full max-w-sm rounded-2xl border bg-white p-6 text-center shadow-sm">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100">
                        <QrCode className="h-7 w-7 text-gray-500" />
                    </div>
                    <h1 className="text-lg font-bold">الطلب عبر QR غير متاح</h1>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">
                        {deliveryOnly
                            ? "هذا المطبخ يستقبل طلبات التوصيل فقط."
                            : "لا يستقبل هذا المطعم الطلبات من الطاولات حالياً."}{" "}
                        يمكنك تصفح القائمة والطلب من هناك.
                    </p>
                    {allowedOrderTypes.length > 0 && (
                        <Link
                            href={`/r/${table.restaurant_slug}`}
                            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground"
                        >
                            عرض قائمة المطعم
                        </Link>
                    )}
                </div>
            </main>
        );
    }

    return (
        <PublicMenuClient
            data={data}
            slug={table.restaurant_slug}
            table={{
                id: tableUlid,
                branch_id: table.branch_id,
                number: table.number,
            }}
        />
    );
}
