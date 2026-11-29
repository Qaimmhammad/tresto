import type { Metadata } from "next";
import DeliveryAreasClient from "./delivery-areas-client";

export const metadata: Metadata = {
    title: "مناطق التوصيل | Eatro",
};

type Props = {
    searchParams: Promise<{ branch?: string }>;
};

export default async function DeliveryAreasPage({ searchParams }: Props) {
    const { branch } = await searchParams;

    return <DeliveryAreasClient initialBranchId={branch ?? null} />;
}
