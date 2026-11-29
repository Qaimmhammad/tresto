"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    Ban,
    ChevronDown,
    ChevronLeft,
    Loader2,
    MapPinned,
    Pencil,
    RotateCcw,
    Search,
    Truck,
} from "lucide-react";

import type Branch from "@/models/branch-model";
import type { AdminDeliveryArea, DeliveryAreaType } from "@/api/delivery-areas/delivery-areas";
import { formatIqd } from "@/helpers/meal-discount";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    getDashboardBranchesAction,
    getDeliverySettingsAction,
    removeDeliverySettingAction,
    saveDeliverySettingAction,
} from "./actions";

const TYPE_LABELS: Record<DeliveryAreaType, string> = {
    governorate: "محافظة",
    district: "قضاء",
    subdistrict: "ناحية / مركز",
    city: "مدينة",
    neighborhood: "حي",
    locality: "منطقة",
};

type AreaStatus =
    | { kind: "custom"; fee: number }
    | { kind: "inherited"; fee: number; from: string }
    | { kind: "disabled" }
    | { kind: "inherited-disabled"; from: string }
    | { kind: "unavailable" };

function getStatus(area: AdminDeliveryArea): AreaStatus {
    if (area.setting) {
        return area.setting.is_enabled ? { kind: "custom", fee: area.setting.delivery_fee } : { kind: "disabled" };
    }

    if (!area.effective) {
        return { kind: "unavailable" };
    }

    const from = area.effective.inherited_from?.name_ar ?? "";

    return area.effective.is_enabled
        ? { kind: "inherited", fee: area.effective.delivery_fee, from }
        : { kind: "inherited-disabled", from };
}

function normalizeSearch(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .replace(/[أإآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي");
}

function matches(area: AdminDeliveryArea, query: string): boolean {
    return (
        normalizeSearch(area.name_ar).includes(query) ||
        normalizeSearch(area.name_en ?? "").includes(query)
    );
}

/** Keeps matching areas plus their ancestors (so results stay in context). */
function filterTree(areas: AdminDeliveryArea[], query: string): AdminDeliveryArea[] {
    return areas.flatMap((area) => {
        if (matches(area, query)) {
            return [area];
        }

        const children = filterTree(area.children, query);

        return children.length > 0 ? [{ ...area, children }] : [];
    });
}

function collectIds(areas: AdminDeliveryArea[], depth: number, maxDepth: number, ids: Set<string>) {
    for (const area of areas) {
        if (depth < maxDepth) {
            ids.add(area.id);
            collectIds(area.children, depth + 1, maxDepth, ids);
        }
    }
}

type EditState = {
    area: AdminDeliveryArea;
    isEnabled: boolean;
    fee: string;
};

export default function DeliveryAreasClient({ initialBranchId }: { initialBranchId: string | null }) {
    const [branches, setBranches] = useState<Branch[] | null>(null);
    const [branchId, setBranchId] = useState<string>("");
    const [tree, setTree] = useState<{ branchId: string; areas: AdminDeliveryArea[] | null } | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState<EditState | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [busyAreaId, setBusyAreaId] = useState<string | null>(null);

    useEffect(() => {
        getDashboardBranchesAction()
            .then((data) => {
                setBranches(data);
                const initial = data.find((branch) => branch.id === initialBranchId) ?? data[0];
                if (initial) {
                    setBranchId(initial.id);
                }
            })
            .catch(() => setBranches([]));
    }, [initialBranchId]);

    useEffect(() => {
        if (!branchId) {
            return;
        }

        let isCancelled = false;

        getDeliverySettingsAction(branchId).then((areas) => {
            if (isCancelled) {
                return;
            }

            setTree({ branchId, areas });

            // First load of a branch: open the governorate and district levels.
            setExpanded((previous) => {
                if (previous.size > 0 || !areas) {
                    return previous;
                }
                const ids = new Set<string>();
                collectIds(areas, 0, 1, ids);
                return ids;
            });
        });

        return () => {
            isCancelled = true;
        };
    }, [branchId, reloadKey]);

    const areas = tree?.branchId === branchId ? tree.areas : null;
    const isLoadingTree = Boolean(branchId) && tree?.branchId !== branchId;
    const query = normalizeSearch(search);

    const visibleAreas = useMemo(() => {
        if (!areas) {
            return [];
        }
        return query ? filterTree(areas, query) : areas;
    }, [areas, query]);

    function toggle(id: string) {
        setExpanded((previous) => {
            const next = new Set(previous);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }

    function openEditor(area: AdminDeliveryArea) {
        setActionError(null);
        setEditing({
            area,
            isEnabled: area.setting?.is_enabled ?? true,
            fee: String(area.setting?.delivery_fee ?? area.effective?.delivery_fee ?? ""),
        });
    }

    async function saveEditor() {
        if (!editing) {
            return;
        }

        const fee = Number(editing.fee);

        if (editing.isEnabled && (editing.fee.trim() === "" || !Number.isInteger(fee) || fee < 0)) {
            setActionError("أدخل أجور توصيل صحيحة بالدينار العراقي (رقم صحيح، 0 أو أكثر).");
            return;
        }

        setIsSaving(true);
        const result = await saveDeliverySettingAction(branchId, editing.area.id, {
            isEnabled: editing.isEnabled,
            deliveryFee: editing.isEnabled ? fee : undefined,
        });
        setIsSaving(false);

        if (!result.success) {
            setActionError(result.message);
            return;
        }

        setEditing(null);
        setReloadKey((key) => key + 1);
    }

    async function resetToInherited(area: AdminDeliveryArea) {
        setActionError(null);
        setBusyAreaId(area.id);
        const result = await removeDeliverySettingAction(branchId, area.id);
        setBusyAreaId(null);

        if (!result.success) {
            setActionError(result.message);
            return;
        }

        setReloadKey((key) => key + 1);
    }

    function renderArea(area: AdminDeliveryArea, depth: number) {
        const status = getStatus(area);
        const hasChildren = area.children.length > 0;
        const isOpen = query !== "" || expanded.has(area.id);
        const isGovernorate = area.type === "governorate";

        return (
            <li key={area.id}>
                <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-100 py-3 pe-2"
                    style={{ paddingInlineStart: `${depth * 20 + 8}px` }}
                >
                    <button
                        type="button"
                        onClick={() => hasChildren && toggle(area.id)}
                        disabled={!hasChildren}
                        aria-label={isOpen ? "طي" : "توسيع"}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 disabled:invisible"
                    >
                        {isOpen ? <ChevronDown size={18} /> : <ChevronLeft size={18} />}
                    </button>

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-gray-950">{area.name_ar}</span>
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">
                                {TYPE_LABELS[area.type]}
                            </span>
                        </div>
                        {area.name_en && (
                            <div dir="ltr" className="text-right text-xs font-semibold text-gray-400">
                                {area.name_en}
                            </div>
                        )}
                    </div>

                    <StatusBadge status={status} />

                    {!isGovernorate && (
                        <div className="flex shrink-0 items-center gap-1">
                            <button
                                type="button"
                                onClick={() => openEditor(area)}
                                className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-blue-700"
                                title="تعديل التوصيل لهذه المنطقة"
                            >
                                <Pencil size={17} />
                            </button>

                            {area.setting && (
                                <button
                                    type="button"
                                    disabled={busyAreaId === area.id}
                                    onClick={() => resetToInherited(area)}
                                    className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-amber-700 disabled:opacity-50"
                                    title="إلغاء الإعداد الخاص والعودة للإعداد الموروث"
                                >
                                    {busyAreaId === area.id ? (
                                        <Loader2 size={17} className="animate-spin" />
                                    ) : (
                                        <RotateCcw size={17} />
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {hasChildren && isOpen && <ul>{area.children.map((child) => renderArea(child, depth + 1))}</ul>}
            </li>
        );
    }

    return (
        <div dir="rtl" className="min-h-screen bg-gray-50 p-4 pb-24 md:p-8">
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <Link
                            href="/dashboard/branches"
                            className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-gray-900"
                        >
                            <ArrowRight size={16} /> الفروع
                        </Link>
                        <h1 className="text-2xl font-extrabold tracking-tight text-gray-950">مناطق التوصيل</h1>
                        <p className="mt-1 text-sm font-semibold text-gray-500">
                            فعّل التوصيل لقضاء أو ناحية أو حي كامل وحدد أجوره، ثم خصّص سعراً أو عطّل مناطق
                            محددة. المناطق الفرعية ترث إعداد المنطقة الأعلى ما لم تخصّص لها إعداداً.
                        </p>
                    </div>
                    <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 sm:flex">
                        <Truck className="text-blue-700" size={24} />
                    </div>
                </div>

                <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2">
                    <label className="space-y-2">
                        <span className="text-sm font-bold text-gray-900">الفرع</span>
                        <select
                            value={branchId}
                            onChange={(event) => {
                                setBranchId(event.target.value);
                                setActionError(null);
                            }}
                            disabled={!branches || branches.length === 0}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        >
                            {branches?.map((branch) => (
                                <option key={branch.id} value={branch.id}>
                                    {branch.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="space-y-2">
                        <span className="text-sm font-bold text-gray-900">بحث عن منطقة</span>
                        <div className="relative">
                            <Search size={17} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="بالعربي أو English"
                                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pe-3 ps-9 text-sm font-semibold text-gray-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>
                    </label>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <StatusBadge status={{ kind: "custom", fee: 0 }} legend="سعر مخصص" />
                    <StatusBadge status={{ kind: "inherited", fee: 0, from: "" }} legend="سعر موروث" />
                    <StatusBadge status={{ kind: "disabled" }} legend="معطّل" />
                    <StatusBadge status={{ kind: "unavailable" }} legend="غير مشمول" />
                </div>

                {actionError && !editing && (
                    <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                        {actionError}
                    </p>
                )}

                <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                    {branches && branches.length === 0 ? (
                        <EmptyState text="لا توجد فروع. أضف فرعاً أولاً من صفحة الفروع." />
                    ) : isLoadingTree || !branches ? (
                        <div className="flex justify-center py-16">
                            <Loader2 className="h-7 w-7 animate-spin text-gray-600" />
                        </div>
                    ) : areas === null ? (
                        <EmptyState text="تعذر تحميل مناطق التوصيل لهذا الفرع. تأكد من صلاحياتك وحاول مجدداً." />
                    ) : visibleAreas.length === 0 ? (
                        <EmptyState text={query ? "لا توجد مناطق مطابقة للبحث." : "لا توجد مناطق متاحة في الدليل الجغرافي حالياً."} />
                    ) : (
                        <ul>{visibleAreas.map((area) => renderArea(area, 0))}</ul>
                    )}
                </div>

                <p className="text-xs font-semibold text-gray-400">
                    الدليل الجغرافي مشترك بين جميع المطاعم وتديره المنصّة. بيانات الحدود مستندة إلى الجهاز
                    المركزي للإحصاء و© OpenStreetMap contributors (ODbL). إذا لم تجد منطقة، تواصل معنا لإضافتها.
                </p>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditing(null);
                        setActionError(null);
                    }
                }}
            >
                <DialogContent dir="rtl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-extrabold text-gray-950">
                            التوصيل إلى {editing?.area.name_ar}
                        </DialogTitle>
                        <DialogDescription className="font-semibold text-gray-600">
                            {editing && editing.area.children.length > 0
                                ? "ينطبق على كل المناطق التابعة لها، إلا المناطق التي لها إعداد خاص."
                                : "إعداد خاص لهذه المنطقة فقط."}
                        </DialogDescription>
                    </DialogHeader>

                    {editing && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditing({ ...editing, isEnabled: true })}
                                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-bold ${editing.isEnabled ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-700"}`}
                                >
                                    <MapPinned size={17} /> يتوفر التوصيل
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEditing({ ...editing, isEnabled: false })}
                                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-bold ${!editing.isEnabled ? "border-red-600 bg-red-50 text-red-700" : "border-gray-300 text-gray-700"}`}
                                >
                                    <Ban size={17} /> لا يتوفر التوصيل
                                </button>
                            </div>

                            {editing.isEnabled && (
                                <label className="block space-y-2">
                                    <span className="text-sm font-bold text-gray-900">أجور التوصيل (د.ع)</span>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        step={250}
                                        dir="ltr"
                                        value={editing.fee}
                                        onChange={(event) => setEditing({ ...editing, fee: event.target.value })}
                                        placeholder="2000"
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    />
                                    <span className="block text-xs font-semibold text-gray-500">
                                        اكتب 0 للتوصيل المجاني.
                                    </span>
                                </label>
                            )}

                            {actionError && <p className="text-sm font-semibold text-red-700">{actionError}</p>}
                        </div>
                    )}

                    <DialogFooter className="gap-2">
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => setEditing(null)}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-bold text-gray-800 hover:bg-gray-100 disabled:opacity-50"
                        >
                            إلغاء
                        </button>
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={saveEditor}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                            حفظ
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function StatusBadge({ status, legend }: { status: AreaStatus; legend?: string }) {
    const base = "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold";

    switch (status.kind) {
        case "custom":
            return (
                <span className={`${base} bg-blue-50 text-blue-700`}>
                    {legend ?? `${formatIqd(status.fee)} · سعر مخصص`}
                </span>
            );
        case "inherited":
            return (
                <span className={`${base} bg-emerald-50 text-emerald-700`} title={status.from ? `موروث من ${status.from}` : undefined}>
                    {legend ?? `${formatIqd(status.fee)} · موروث`}
                </span>
            );
        case "disabled":
            return <span className={`${base} bg-red-50 text-red-700`}>{legend ?? "معطّل"}</span>;
        case "inherited-disabled":
            return (
                <span className={`${base} bg-red-50 text-red-600`} title={`معطّل من ${status.from}`}>
                    {legend ?? "غير متاح (موروث)"}
                </span>
            );
        case "unavailable":
            return <span className={`${base} bg-gray-100 text-gray-500`}>{legend ?? "غير مشمول"}</span>;
    }
}

function EmptyState({ text }: { text: string }) {
    return <p className="py-14 text-center text-sm font-bold text-gray-500">{text}</p>;
}
