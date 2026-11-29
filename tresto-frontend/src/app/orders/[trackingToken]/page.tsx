import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTrackedOrder } from "@/api/orders/order-tracking";
import OrderTrackingClient from "./order-tracking-client";

type Props = {
    params: Promise<{
        trackingToken: string;
    }>;
};

export const metadata: Metadata = {
    title: "تتبع الطلب | Eatro",
    description: "تابع حالة طلبك لحظة بلحظة.",
    // The URL contains the order's secret token: keep it out of search engines.
    robots: { index: false, follow: false },
};

export default async function OrderTrackingPage({ params }: Props) {
    const { trackingToken } = await params;

    const order = await getTrackedOrder(trackingToken);

    if (!order) {
        notFound();
    }

    return <OrderTrackingClient initialOrder={order} />;
}
