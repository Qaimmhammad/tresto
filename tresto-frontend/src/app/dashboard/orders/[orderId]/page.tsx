import OrderDetails from "@/app/employee-dashboard/orders/[orderId]/order-details";

type Props = {
    params: Promise<{
        orderId: string;
    }>;
};

/** The owner opens orders here, so the sidebar and the way back stay in the owner dashboard. */
export default async function DashboardOrderPage({ params }: Props) {
    const { orderId } = await params;

    return <OrderDetails orderId={orderId} backHref="/dashboard/orders" />;
}
