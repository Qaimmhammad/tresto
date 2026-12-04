import OrdersClient from "./orders-client";

import { getCurrentUser } from "../../api/auth/user";
import { getOrders } from "@/api/orders/orders";
import { getOrderChannelName } from "@/helpers/order-channel";
import { parseOrderPeriod } from "./order-periods";

// The header and <main> come from dashboard/layout.tsx.
export default async function OrdersPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    // ?period=all|today|week|month, so dashboard cards can open the matching view.
    const period = parseOrderPeriod((await searchParams).period);

    const [orders, user] = await Promise.all([
        getOrders(period),
        getCurrentUser(),
    ]);

    return (
        <div
            dir="rtl"
            className="min-h-screen bg-[#FAF8F5] p-4 text-right"
        >
            <div className="mx-auto w-full max-w-5xl space-y-6">
                <OrdersClient
                    // Remount when the period in the URL changes so the list and selector reset together.
                    key={period}
                    initialOrders={orders}
                    initialPeriod={period}
                    channelName={getOrderChannelName(
                        user?.user.role,
                        user?.restaurant?.id,
                        user?.user.branch_id
                    )}
                />
            </div>
        </div>
    );
}
