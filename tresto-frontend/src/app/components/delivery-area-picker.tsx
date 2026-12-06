"use client";

import { MapPinned } from "lucide-react";
import type { CustomerDeliveryDistrict } from "@/api/delivery-areas/delivery-areas";
import { formatIqd } from "@/helpers/meal-discount";

export type SelectedDeliveryArea = {
    id: string;
    name: string;
    deliveryFee: number;
};

type DeliveryAreaPickerProps = {
    /** Districts the selected branch delivers to (already filtered by the backend). */
    areas: CustomerDeliveryDistrict[] | null;
    isLoading: boolean;
    loadError: string | null;
    /** [districtId, neighborhoodId?] */
    path: string[];
    onPathChange: (path: string[], selected: SelectedDeliveryArea | null) => void;
};

/** The neighborhood for a path, as the checkout sends and shows it. */
function selectionFor(areas: CustomerDeliveryDistrict[], path: string[]): SelectedDeliveryArea | null {
    const district = areas.find((item) => item.id === path[0]);
    const neighborhood = district?.neighborhoods.find((item) => item.id === path[1]);

    return district && neighborhood
        ? { id: neighborhood.id, name: `${district.name} - ${neighborhood.name}`, deliveryFee: neighborhood.delivery_fee }
        : null;
}

/** Starting choice: picks the district (and neighborhood) automatically when there is only one. */
export function initialDeliverySelection(
    areas: CustomerDeliveryDistrict[],
): { path: string[]; selected: SelectedDeliveryArea | null } {
    if (areas.length !== 1) {
        return { path: [], selected: null };
    }

    const district = areas[0];
    const path = district.neighborhoods.length === 1 ? [district.id, district.neighborhoods[0].id] : [district.id];

    return { path, selected: selectionFor(areas, path) };
}

/**
 * Two steps: the district (قضاء / ناحية), then the neighborhood with its delivery fee.
 */
export default function DeliveryAreaPicker({
    areas,
    isLoading,
    loadError,
    path,
    onPathChange,
}: DeliveryAreaPickerProps) {
    if (isLoading) {
        return <p className="text-xs font-semibold text-muted-foreground">جارِ تحميل مناطق التوصيل...</p>;
    }

    if (loadError) {
        return <p className="text-xs font-semibold text-destructive">{loadError}</p>;
    }

    if (!areas || areas.length === 0) {
        return (
            <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                هذا الفرع لا يوفّر التوصيل حالياً. يمكنك اختيار فرع آخر أو الاستلام من الفرع.
            </p>
        );
    }

    const district = areas.find((item) => item.id === path[0]);
    const selected = selectionFor(areas, path);

    function chooseDistrict(id: string) {
        const next = areas!.find((item) => item.id === id);
        const nextPath = next && next.neighborhoods.length === 1 ? [id, next.neighborhoods[0].id] : [id];

        onPathChange(nextPath, selectionFor(areas!, nextPath));
    }

    function chooseNeighborhood(id: string) {
        const nextPath = [path[0], id];

        onPathChange(nextPath, selectionFor(areas!, nextPath));
    }

    const selectClass = "w-full rounded-xl border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary";

    return (
        <div className="space-y-3">
            <label className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <MapPinned className="h-3.5 w-3.5" /> منطقة التوصيل <span className="text-destructive">*</span>
            </label>

            <select
                aria-label="القضاء أو الناحية"
                value={path[0] ?? ""}
                onChange={(event) => chooseDistrict(event.target.value)}
                className={selectClass}
            >
                <option value="" disabled>
                    اختر القضاء أو الناحية
                </option>
                {areas.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.name}
                    </option>
                ))}
            </select>

            {district && (
                <select
                    aria-label="المنطقة"
                    value={path[1] ?? ""}
                    onChange={(event) => chooseNeighborhood(event.target.value)}
                    className={selectClass}
                >
                    <option value="" disabled>
                        اختر المنطقة
                    </option>
                    {district.neighborhoods.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name} — {formatIqd(item.delivery_fee)}
                        </option>
                    ))}
                </select>
            )}

            {selected && (
                <p className="flex items-center justify-between rounded-xl bg-primary/10 p-3 text-xs font-semibold text-primary">
                    <span>أجور التوصيل إلى {selected.name}</span>
                    <span>{formatIqd(selected.deliveryFee)}</span>
                </p>
            )}
        </div>
    );
}
