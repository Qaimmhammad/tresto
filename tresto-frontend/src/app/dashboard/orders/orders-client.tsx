"use client";

import { useState } from "react";
import { useLiveOrders } from "@/helpers/use-live-orders";
import OrdersTable from "@/components/admin/orders-table";

import getOrdersAction from "../../employee-dashboard/get-orders-action";
import { ORDER_PERIODS, isOrderPeriod, type OrderPeriod } from "./order-periods";

type OrdersClientProps = {
    initialOrders: any[];
    initialPeriod: OrderPeriod;
    channelName?: string;
    showBranch?: boolean;
};

export default function OrdersClient({
    initialOrders,
    initialPeriod,
    channelName,
    showBranch = false,
}: OrdersClientProps) {
    const [orders, setOrders] = useState(initialOrders);
    const [selectedDate, setSelectedDate] = useState<OrderPeriod>(initialPeriod);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useLiveOrders(channelName, setOrders);

    async function handleDateChange(date: string) {
        if (!isOrderPeriod(date)) {
            return;
        }

        setSelectedDate(date);
        setLoading(true);
        setError(null);

        // Keep the URL in sync so refresh and back keep the chosen period, without a server round trip.
        window.history.replaceState(null, "", `?period=${date}`);

        try {
            const newOrders = await getOrdersAction(date);
            setOrders(newOrders);
        } catch {
            setError("حدث خطأ أثناء تحميل الطلبات.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <OrdersTable
            orders={orders}
            periods={ORDER_PERIODS}
            selectedPeriod={selectedDate}
            onPeriodChange={handleDateChange}
            loading={loading}
            error={error}
            orderHrefBase="/dashboard/orders"
            showBranch={showBranch}
        />
    );
}
