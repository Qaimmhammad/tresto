"use client";

import { useState } from "react";
import { useLiveOrders } from "@/helpers/use-live-orders";
import OrdersTable from "@/components/admin/orders-table";
import getOrdersAction from "./get-orders-action";

const EMPLOYEE_PERIODS = [
    { value: "today", label: "اليوم" },
    { value: "week", label: "هذا الأسبوع" },
    { value: "month", label: "هذا الشهر" },
] as const;

type OrdersClientProps = {
    initialOrders: any[];
    channelName?: string;
};

export default function OrdersClient({
    initialOrders,
    channelName
}: OrdersClientProps) {
    const [orders, setOrders] = useState(initialOrders);
    const [selectedDate, setSelectedDate] = useState("today");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useLiveOrders(channelName, setOrders);

    async function handleDateChange(date: string) {
        setSelectedDate(date);
        setLoading(true);
        setError(null);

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
            periods={EMPLOYEE_PERIODS}
            selectedPeriod={selectedDate}
            onPeriodChange={handleDateChange}
            loading={loading}
            error={error}
        />
    );
}
