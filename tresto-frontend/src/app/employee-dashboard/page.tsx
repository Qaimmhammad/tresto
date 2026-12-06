import OrdersClient from "./orders-client";
import { AdminPage } from "@/components/admin/admin-page";

import { getCurrentUser } from "../api/auth/user";
import { getOrders } from "@/api/orders/orders";
import { getOrderChannelName } from "@/helpers/order-channel";

export default async function OrdersPage() {
    const [orders, user] = await Promise.all([
        getOrders("today"),
        getCurrentUser(),
    ]);

    return (
        <AdminPage>
            <div>
                <OrdersClient
                    initialOrders={orders}
                    channelName={getOrderChannelName(
                        user?.user.role,
                        user?.restaurant?.id,
                        user?.user.branch_id
                    )}
                />
            </div>
        </AdminPage>
    );
}
