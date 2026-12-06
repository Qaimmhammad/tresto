import { getPlatformDeliveryAreas } from "@/api/platform-admin/delivery-areas";
import DeliveryAreasManager from "./delivery-areas-manager";

export const metadata = {
    title: "مناطق التوصيل | إدارة المنصة",
};

export default async function PlatformDeliveryAreasPage() {
    const districts = await getPlatformDeliveryAreas().catch(() => null);

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-semibold">مناطق التوصيل</h1>
                <p className="text-sm text-gray-600">
                    الأقضية والنواحي ومناطقها. المطاعم تختار منها ما يوصل إليه كل فرع وسعره، ولا يمكنها تعديلها.
                </p>
            </div>

            {districts ? (
                <DeliveryAreasManager initialDistricts={districts} />
            ) : (
                <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    تعذر تحميل مناطق التوصيل. حدّث الصفحة.
                </p>
            )}
        </div>
    );
}
