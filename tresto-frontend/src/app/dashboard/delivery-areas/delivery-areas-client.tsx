"use client";

import { callAction } from "@/helpers/action-result";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Copy, Loader2, MapPinned, Save, Search } from "lucide-react";

import type Branch from "@/models/branch-model";
import type { DeliverySettingInput, DeliverySettingsDistrict } from "@/api/delivery-areas/delivery-areas";
import { getDashboardBranchesAction, getDeliverySettingsAction, saveDeliverySettingsAction } from "./actions";

/**
 * The page keeps an editable copy ("draft") of the branch's settings and saves it all at once.
 *  - District: on/off + one price that every neighborhood inherits.
 *  - Neighborhood: "inherit" (follows its district), "custom" (own price) or "off" (skipped).
 */
type DistrictDraft = { enabled: boolean; fee: string };
type NeighborhoodDraft = { mode: "inherit" | "custom" | "off"; fee: string };
type Draft = {
    districts: Record<string, DistrictDraft>;
    neighborhoods: Record<string, NeighborhoodDraft>;
};

function toDraft(districts: DeliverySettingsDistrict[]): Draft {
    const draft: Draft = { districts: {}, neighborhoods: {} };

    for (const district of districts) {
        draft.districts[district.id] = {
            enabled: district.setting?.is_enabled === true,
            fee: district.setting?.delivery_fee != null ? String(district.setting.delivery_fee) : "",
        };

        for (const neighborhood of district.neighborhoods) {
            const setting = neighborhood.setting;
            draft.neighborhoods[neighborhood.id] = !setting
                ? { mode: "inherit", fee: "" }
                : setting.is_enabled
                    ? { mode: "custom", fee: setting.delivery_fee != null ? String(setting.delivery_fee) : "" }
                    : { mode: "off", fee: "" };
        }
    }

    return draft;
}

function isValidFee(value: string): boolean {
    return /^\d+$/.test(value.trim()) && Number(value) <= 1_000_000;
}

/** Turns the draft into the rows the API stores. Returns null while a needed price is missing. */
function toPayload(districts: DeliverySettingsDistrict[], draft: Draft): DeliverySettingInput[] | null {
    const rows: DeliverySettingInput[] = [];

    for (const district of districts) {
        const own = draft.districts[district.id];

        if (own.enabled) {
            if (!isValidFee(own.fee)) {
                return null;
            }
            rows.push({ delivery_area_id: district.id, is_enabled: true, delivery_fee: Number(own.fee) });
        }

        for (const neighborhood of district.neighborhoods) {
            const item = draft.neighborhoods[neighborhood.id];

            if (item.mode === "custom") {
                if (!isValidFee(item.fee)) {
                    return null;
                }
                rows.push({ delivery_area_id: neighborhood.id, is_enabled: true, delivery_fee: Number(item.fee) });
            } else if (item.mode === "off" && own.enabled) {
                // "Off" only matters while the district is on; otherwise it delivers nowhere anyway.
                rows.push({ delivery_area_id: neighborhood.id, is_enabled: false, delivery_fee: null });
            }
        }
    }

    return rows;
}

function normalizeSearch(value: string): string {
    return value.trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
}

export default function DeliveryAreasClient({ initialBranchId }: { initialBranchId: string | null }) {
    const [branches, setBranches] = useState<Branch[] | null>(null);
    const [branchId, setBranchId] = useState("");
    const [areas, setAreas] = useState<{ branchId: string; districts: DeliverySettingsDistrict[] | null } | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [savedDraft, setSavedDraft] = useState<string>("");
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [search, setSearch] = useState("");
    const [copyFromId, setCopyFromId] = useState("");
    const [isCopying, setIsCopying] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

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

        getDeliverySettingsAction(branchId).then((districts) => {
            if (isCancelled) {
                return;
            }

            setAreas({ branchId, districts });
            const loaded = districts ? toDraft(districts) : null;
            setDraft(loaded);
            setSavedDraft(JSON.stringify(loaded));
            // Districts start closed; each shows how many of its neighborhoods the branch delivers to.
            setExpanded(new Set());
        });

        return () => {
            isCancelled = true;
        };
    }, [branchId, reloadKey]);

    const districts = areas?.branchId === branchId ? areas.districts : null;
    const isLoading = Boolean(branchId) && areas?.branchId !== branchId;
    const isDirty = draft !== null && JSON.stringify(draft) !== savedDraft;
    const query = normalizeSearch(search);

    const visibleDistricts = useMemo(() => {
        if (!districts) {
            return [];
        }

        if (!query) {
            return districts;
        }

        return districts.flatMap((district) => {
            if (normalizeSearch(district.name).includes(query)) {
                return [district];
            }

            const neighborhoods = district.neighborhoods.filter((item) => normalizeSearch(item.name).includes(query));

            return neighborhoods.length > 0 ? [{ ...district, neighborhoods }] : [];
        });
    }, [districts, query]);

    function delivers(districtId: string, neighborhoodId: string): boolean {
        const item = draft!.neighborhoods[neighborhoodId];

        return item.mode === "custom" || (item.mode === "inherit" && draft!.districts[districtId].enabled);
    }

    function deliveringCount(district: DeliverySettingsDistrict): number {
        return district.neighborhoods.filter((item) => delivers(district.id, item.id)).length;
    }

    const totalDelivering = draft && districts
        ? districts.reduce((sum, district) => sum + deliveringCount(district), 0)
        : 0;

    function updateDistrict(id: string, change: Partial<DistrictDraft>) {
        setMessage(null);
        setDraft((previous) => previous && {
            ...previous,
            districts: { ...previous.districts, [id]: { ...previous.districts[id], ...change } },
        });
    }

    function updateNeighborhood(id: string, value: NeighborhoodDraft) {
        setMessage(null);
        setDraft((previous) => previous && {
            ...previous,
            neighborhoods: { ...previous.neighborhoods, [id]: value },
        });
    }

    function toggleNeighborhood(districtId: string, neighborhoodId: string, checked: boolean) {
        const districtOn = draft!.districts[districtId].enabled;

        if (checked) {
            // Back on: follow the district when it delivers, otherwise ask for its own price.
            updateNeighborhood(neighborhoodId, districtOn ? { mode: "inherit", fee: "" } : { mode: "custom", fee: "" });
        } else {
            updateNeighborhood(neighborhoodId, districtOn ? { mode: "off", fee: "" } : { mode: "inherit", fee: "" });
        }
    }

    function changeNeighborhoodFee(districtId: string, neighborhoodId: string, fee: string) {
        const districtOn = draft!.districts[districtId].enabled;

        // Clearing the price goes back to the district's price (when the district delivers).
        updateNeighborhood(
            neighborhoodId,
            fee.trim() === "" && districtOn ? { mode: "inherit", fee: "" } : { mode: "custom", fee },
        );
    }

    function toggleExpanded(id: string) {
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

    async function copyFromBranch() {
        if (!copyFromId) {
            return;
        }

        setIsCopying(true);
        setMessage(null);
        const source = await getDeliverySettingsAction(copyFromId);
        setIsCopying(false);

        if (!source) {
            setMessage({ kind: "error", text: "تعذر تحميل إعدادات الفرع الآخر." });
            return;
        }

        setDraft(toDraft(source));
        setMessage({ kind: "success", text: "تم نسخ المناطق والأسعار. راجعها ثم اضغط حفظ." });
    }

    async function save() {
        if (!draft || !districts) {
            return;
        }

        const payload = toPayload(districts, draft);

        if (!payload) {
            setMessage({ kind: "error", text: "أدخل سعراً صحيحاً (0 أو أكثر) لكل قضاء أو منطقة مفعّلة." });
            return;
        }

        setIsSaving(true);
        setMessage(null);
        const result = await callAction(() => saveDeliverySettingsAction(branchId, payload));
        setIsSaving(false);

        if (!result.success) {
            setMessage({ kind: "error", text: result.message });
            return;
        }

        const saved = toDraft(result.data);
        setAreas({ branchId, districts: result.data });
        setDraft(saved);
        setSavedDraft(JSON.stringify(saved));
        setMessage({ kind: "success", text: "تم حفظ مناطق التوصيل." });
    }

    const otherBranches = (branches ?? []).filter((branch) => branch.id !== branchId);

    return (
        <div className="mx-auto max-w-4xl space-y-5 p-4 pb-40 md:p-8 md:pb-40" dir="rtl">
            <div className="flex items-center gap-3">
                <Link
                    href="/dashboard/branches"
                    aria-label="العودة إلى الفروع"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border bg-card hover:bg-muted"
                >
                    <ArrowRight size={18} />
                </Link>
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-extrabold">
                        <MapPinned className="h-5 w-5 text-primary" /> مناطق وأجور التوصيل
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        فعّل القضاء وأدخل سعراً واحداً ليشمل كل مناطقه، ثم خصّص منطقة بسعر مختلف أو أوقفها إن احتجت.
                    </p>
                </div>
            </div>

            {branches === null ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> جارِ تحميل الفروع...
                </p>
            ) : branches.length === 0 ? (
                <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">لا توجد فروع بعد.</p>
            ) : (
                <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
                    <label className="space-y-1 text-sm font-semibold">
                        <span>الفرع</span>
                        <select
                            value={branchId}
                            onChange={(event) => {
                                if (isDirty && !window.confirm("لديك تغييرات غير محفوظة. هل تريد تجاهلها؟")) {
                                    return;
                                }
                                setMessage(null);
                                setBranchId(event.target.value);
                                // Keep the address in step, so a reload stays on this branch.
                                window.history.replaceState(null, "", `?branch=${encodeURIComponent(event.target.value)}`);
                            }}
                            className="w-full rounded-lg border bg-background p-2.5 text-sm"
                        >
                            {branches.map((branch) => (
                                <option key={branch.id} value={branch.id}>{branch.name}</option>
                            ))}
                        </select>
                    </label>

                    {otherBranches.length > 0 && (
                        <div className="space-y-1 text-sm font-semibold">
                            <span>نسخ الإعدادات من فرع آخر</span>
                            <div className="flex gap-2">
                                <select
                                    aria-label="الفرع الذي تُنسخ منه الإعدادات"
                                    value={copyFromId}
                                    onChange={(event) => setCopyFromId(event.target.value)}
                                    className="min-w-0 flex-1 rounded-lg border bg-background p-2.5 text-sm"
                                >
                                    <option value="">اختر فرعاً</option>
                                    {otherBranches.map((branch) => (
                                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={copyFromBranch}
                                    disabled={!copyFromId || isCopying || !draft}
                                    className="flex items-center gap-1.5 rounded-lg border px-3 text-sm font-bold hover:bg-muted disabled:opacity-50"
                                >
                                    {isCopying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                                    نسخ
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> جارِ تحميل المناطق...
                </p>
            ) : branchId && (!districts || !draft) ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                    تعذر تحميل مناطق التوصيل لهذا الفرع.{" "}
                    <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="font-bold underline">
                        إعادة المحاولة
                    </button>
                </div>
            ) : districts && draft ? (
                <>
                    <div className="relative">
                        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="ابحث عن قضاء أو منطقة..."
                            aria-label="بحث في المناطق"
                            className="w-full rounded-xl border bg-card py-2.5 pr-9 pl-3 text-sm"
                        />
                    </div>

                    {districts.length === 0 ? (
                        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                            لم تُضف مناطق التوصيل بعد. تواصل مع إدارة المنصة.
                        </p>
                    ) : visibleDistricts.length === 0 ? (
                        <p className="text-sm text-muted-foreground">لا توجد نتائج مطابقة.</p>
                    ) : (
                        <ul className="space-y-3">
                            {visibleDistricts.map((district) => {
                                const own = draft.districts[district.id];
                                const isOpen = Boolean(query) || expanded.has(district.id);
                                const count = deliveringCount(district);
                                const total = districts.find((item) => item.id === district.id)!.neighborhoods.length;
                                const feeInvalid = own.enabled && !isValidFee(own.fee);

                                return (
                                    <li key={district.id} className={`rounded-xl border bg-card ${own.enabled ? "border-primary/40" : ""}`}>
                                        <div className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                                            <label className="flex min-w-0 basis-full cursor-pointer items-center gap-3 sm:basis-0 sm:flex-1">
                                                <input
                                                    type="checkbox"
                                                    checked={own.enabled}
                                                    onChange={(event) => updateDistrict(district.id, { enabled: event.target.checked })}
                                                    className="h-5 w-5 shrink-0 accent-primary"
                                                />
                                                <span className="min-w-0">
                                                    <span className="block truncate font-bold">{district.name}</span>
                                                    <span className="block text-xs text-muted-foreground">
                                                        {count > 0 ? `يوصل إلى ${count} من ${total} منطقة` : `${total} منطقة`}
                                                    </span>
                                                </span>
                                            </label>

                                            {own.enabled && (
                                                <label className="flex items-center gap-2 text-sm">
                                                    <span className="text-muted-foreground">السعر</span>
                                                    <input
                                                        type="number"
                                                        inputMode="numeric"
                                                        min={0}
                                                        step={250}
                                                        value={own.fee}
                                                        autoFocus={own.fee === ""}
                                                        onChange={(event) => updateDistrict(district.id, { fee: event.target.value })}
                                                        aria-label={`سعر التوصيل إلى ${district.name}`}
                                                        aria-invalid={feeInvalid}
                                                        placeholder="مثلاً 3000"
                                                        className={`w-28 rounded-lg border bg-background p-2 text-sm ${feeInvalid ? "border-destructive" : ""}`}
                                                    />
                                                    <span className="text-xs text-muted-foreground">د.ع</span>
                                                </label>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => toggleExpanded(district.id)}
                                                aria-expanded={isOpen}
                                                className="ms-auto flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                                            >
                                                المناطق
                                                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                                            </button>
                                        </div>

                                        {isOpen && (
                                            <ul className="divide-y border-t">
                                                {district.neighborhoods.map((neighborhood) => {
                                                    const item = draft.neighborhoods[neighborhood.id];
                                                    const isOn = delivers(district.id, neighborhood.id);
                                                    const itemInvalid = item.mode === "custom" && !isValidFee(item.fee);

                                                    return (
                                                        <li key={neighborhood.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:pr-12">
                                                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isOn}
                                                                    onChange={(event) => toggleNeighborhood(district.id, neighborhood.id, event.target.checked)}
                                                                    className="h-4 w-4 shrink-0 accent-primary"
                                                                />
                                                                <span className={isOn ? "font-medium" : "text-muted-foreground"}>{neighborhood.name}</span>
                                                            </label>

                                                            {isOn ? (
                                                                <div className="flex items-center gap-2 text-xs">
                                                                    <input
                                                                        type="number"
                                                                        inputMode="numeric"
                                                                        min={0}
                                                                        step={250}
                                                                        value={item.mode === "custom" ? item.fee : ""}
                                                                        placeholder={own.enabled && isValidFee(own.fee) ? own.fee : "السعر"}
                                                                        onChange={(event) => changeNeighborhoodFee(district.id, neighborhood.id, event.target.value)}
                                                                        aria-label={`سعر التوصيل إلى ${neighborhood.name}`}
                                                                        aria-invalid={itemInvalid}
                                                                        className={`w-24 rounded-lg border bg-background p-1.5 text-sm ${itemInvalid ? "border-destructive" : ""}`}
                                                                    />
                                                                    <span className="w-24 text-muted-foreground">
                                                                        {item.mode === "custom" ? "سعر خاص" : `من ${district.name}`}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-xs text-muted-foreground">
                                                                    {item.mode === "off" ? "متوقف" : "لا يوصل"}
                                                                </span>
                                                            )}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </>
            ) : null}

            {draft && districts && (
                <div className="fixed inset-x-0 bottom-16 z-40 border-t bg-background/95 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] backdrop-blur">
                    <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3" dir="rtl">
                        <div className="text-sm">
                            {message ? (
                                <span role={message.kind === "error" ? "alert" : "status"} className={message.kind === "error" ? "font-semibold text-destructive" : "font-semibold text-emerald-700"}>
                                    {message.text}
                                </span>
                            ) : (
                                <span className="text-muted-foreground">
                                    يوصل هذا الفرع إلى {totalDelivering} منطقة{isDirty ? " · تغييرات غير محفوظة" : ""}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={save}
                            disabled={!isDirty || isSaving}
                            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            حفظ
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
