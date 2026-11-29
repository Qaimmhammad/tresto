"use client";

import { MapPinned } from "lucide-react";
import type { CustomerDeliveryArea, DeliveryAreaType } from "@/api/delivery-areas/delivery-areas";
import { formatIqd } from "@/helpers/meal-discount";

const LEVEL_LABELS: Record<DeliveryAreaType, string> = {
    governorate: "المحافظة",
    district: "القضاء",
    subdistrict: "الناحية / المركز",
    city: "المدينة",
    neighborhood: "الحي",
    locality: "المنطقة",
};

export type SelectedDeliveryArea = {
    id: string;
    name: string;
    deliveryFee: number;
};

type DeliveryAreaPickerProps = {
    /** Areas the selected branch delivers to (already filtered by the backend). */
    areas: CustomerDeliveryArea[] | null;
    isLoading: boolean;
    loadError: string | null;
    /** Ids from the top level down to the current choice. */
    path: string[];
    onPathChange: (path: string[], selected: SelectedDeliveryArea | null) => void;
};

function findPath(areas: CustomerDeliveryArea[], path: string[]): CustomerDeliveryArea[] {
    const nodes: CustomerDeliveryArea[] = [];
    let level = areas;

    for (const id of path) {
        const node = level.find((area) => area.id === id);

        if (!node) {
            break;
        }

        nodes.push(node);
        level = node.children;
    }

    return nodes;
}

/**
 * Starting choice for a freshly loaded tree: walks down while each level has a single option
 * (e.g. the only governorate), returning the path and the area if that already reaches a leaf.
 */
export function initialDeliverySelection(
    areas: CustomerDeliveryArea[],
): { path: string[]; selected: SelectedDeliveryArea | null } {
    const path: string[] = [];
    let level = areas;
    let node: CustomerDeliveryArea | undefined;

    while (level.length === 1) {
        node = level[0];
        path.push(node.id);
        level = node.children;
    }

    const selected =
        node && node.children.length === 0 && node.delivery_fee !== null
            ? { id: node.id, name: node.name_ar, deliveryFee: node.delivery_fee }
            : null;

    return { path, selected };
}

/**
 * Picks a selectable area level by level (governorate → district → ... ). Only the levels that
 * exist under the current choice are shown, and single-option levels are chosen automatically.
 */
export default function DeliveryAreaPicker({
    areas,
    isLoading,
    loadError,
    path,
    onPathChange,
}: DeliveryAreaPickerProps) {
    if (isLoading) {
        return <p className="text-xs font-medium text-muted-foreground">جارِ تحميل مناطق التوصيل...</p>;
    }

    if (loadError) {
        return <p className="text-xs font-medium text-destructive">{loadError}</p>;
    }

    if (!areas || areas.length === 0) {
        return (
            <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                هذا الفرع لا يوفّر التوصيل حالياً. يمكنك اختيار فرع آخر أو الاستلام من الفرع.
            </p>
        );
    }

    const nodes = findPath(areas, path);
    const levels: CustomerDeliveryArea[][] = [areas, ...nodes.map((node) => node.children)].filter(
        (level) => level.length > 0,
    );
    const leaf = nodes.at(-1);
    const selectedLeaf = leaf && leaf.children.length === 0 ? leaf : null;

    function choose(levelIndex: number, id: string) {
        const nextPath = [...path.slice(0, levelIndex), id].filter(Boolean);

        // Auto-descend through levels that offer a single option.
        let node = findPath(areas!, nextPath).at(-1);

        while (node && node.children.length === 1) {
            nextPath.push(node.children[0].id);
            node = node.children[0];
        }

        const selected =
            node && node.children.length === 0 && node.delivery_fee !== null
                ? { id: node.id, name: node.name_ar, deliveryFee: node.delivery_fee }
                : null;

        onPathChange(nextPath, selected);
    }

    return (
        <div className="space-y-3">
            <label className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <MapPinned className="h-3.5 w-3.5" /> منطقة التوصيل <span className="text-destructive">*</span>
            </label>

            {levels.map((options, index) => (
                <select
                    key={index}
                    aria-label={LEVEL_LABELS[options[0].type] ?? "المنطقة"}
                    value={path[index] ?? ""}
                    onChange={(event) => choose(index, event.target.value)}
                    className="w-full rounded-xl border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                    <option value="" disabled>
                        اختر {LEVEL_LABELS[options[0].type] ?? "المنطقة"}
                    </option>
                    {options.map((area) => (
                        <option key={area.id} value={area.id}>
                            {area.name_ar}
                            {area.children.length === 0 && area.delivery_fee !== null
                                ? ` — ${formatIqd(area.delivery_fee)}`
                                : ""}
                        </option>
                    ))}
                </select>
            ))}

            {selectedLeaf && selectedLeaf.delivery_fee !== null && (
                <p className="flex items-center justify-between rounded-xl bg-primary/10 p-3 text-xs font-bold text-primary">
                    <span>أجور التوصيل إلى {selectedLeaf.name_ar}</span>
                    <span>{formatIqd(selectedLeaf.delivery_fee)}</span>
                </p>
            )}

            <p className="text-[10px] text-muted-foreground">
                أسماء المناطق مستندة جزئياً إلى بيانات © OpenStreetMap contributors.
            </p>
        </div>
    );
}
