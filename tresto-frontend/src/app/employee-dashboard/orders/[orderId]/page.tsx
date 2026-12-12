import OrderDetails from "./order-details";

type Props = {
    params: Promise<{
        orderId: string;
    }>;
};

export default async function EmployeeOrderPage({ params }: Props) {
    const { orderId } = await params;

    return <OrderDetails orderId={orderId} backHref="/employee-dashboard" />;
}
