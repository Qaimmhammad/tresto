"use client";

import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { PlatformDeliveryArea, PlatformDeliveryDistrict } from "@/api/platform-admin/delivery-areas";
import { createAreaAction, deleteAreaAction, moveAreaAction, renameAreaAction, type AreaActionResult } from "./actions";

type Props = {
    initialDistricts: PlatformDeliveryDistrict[];
};

/** Add form: a district (parentId null) or a neighborhood of one district. */
function AddAreaForm({
    parentId,
    placeholder,
    disabled,
    onAdd,
}: {
    parentId: string | null;
    placeholder: string;
    disabled: boolean;
    onAdd: (name: string, parentId: string | null) => Promise<boolean>;
}) {
    const [name, setName] = useState("");

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (name.trim() && (await onAdd(name.trim(), parentId))) {
            setName("");
        }
    }

    return (
        <form onSubmit={submit} className="flex gap-2">
            <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                maxLength={100}
                className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
            />
            <button
                type="submit"
                disabled={disabled || !name.trim()}
                className="flex items-center gap-1 rounded-[10px] bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
                <Plus className="size-4" /> إضافة
            </button>
        </form>
    );
}

/** One area's name with rename, move and delete controls. */
function AreaRow({
    area,
    isFirst,
    isLast,
    busy,
    deleteWarning,
    onRename,
    onMove,
    onDelete,
    children,
}: {
    area: PlatformDeliveryArea;
    isFirst: boolean;
    isLast: boolean;
    busy: boolean;
    deleteWarning: string;
    onRename: (id: string, name: string) => Promise<boolean>;
    onMove: (id: string, direction: "up" | "down") => void;
    onDelete: (id: string) => void;
    children?: React.ReactNode;
}) {
    const [editName, setEditName] = useState<string | null>(null);

    async function saveName(event: FormEvent) {
        event.preventDefault();

        if (editName !== null && editName.trim() && (await onRename(area.id, editName.trim()))) {
            setEditName(null);
        }
    }

    const iconButton = "flex size-8 items-center justify-center rounded-lg border text-gray-600 transition hover:bg-gray-100 disabled:opacity-40";

    return (
        <div className="flex flex-wrap items-center gap-2">
            {editName !== null ? (
                <form onSubmit={saveName} className="flex min-w-0 flex-1 gap-2">
                    <input
                        autoFocus
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        aria-label={`الاسم الجديد لـ ${area.name}`}
                        maxLength={100}
                        className="min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-sm"
                    />
                    <button type="submit" disabled={busy} aria-label="حفظ الاسم" className={iconButton}>
                        <Check className="size-4" />
                    </button>
                    <button type="button" onClick={() => setEditName(null)} aria-label="إلغاء" className={iconButton}>
                        <X className="size-4" />
                    </button>
                </form>
            ) : (
                <div className="min-w-0 flex-1">{children ?? <span className="text-sm">{area.name}</span>}</div>
            )}

            {editName === null && (
                <div className="flex gap-1">
                    <button type="button" disabled={busy || isFirst} onClick={() => onMove(area.id, "up")} aria-label={`نقل ${area.name} للأعلى`} className={iconButton}>
                        <ArrowUp className="size-4" />
                    </button>
                    <button type="button" disabled={busy || isLast} onClick={() => onMove(area.id, "down")} aria-label={`نقل ${area.name} للأسفل`} className={iconButton}>
                        <ArrowDown className="size-4" />
                    </button>
                    <button type="button" disabled={busy} onClick={() => setEditName(area.name)} aria-label={`تعديل اسم ${area.name}`} className={iconButton}>
                        <Pencil className="size-4" />
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm(deleteWarning)) {
                                onDelete(area.id);
                            }
                        }}
                        aria-label={`حذف ${area.name}`}
                        className={`${iconButton} hover:border-red-300 hover:bg-red-50 hover:text-red-700`}
                    >
                        <Trash2 className="size-4" />
                    </button>
                </div>
            )}
        </div>
    );
}

export default function DeliveryAreasManager({ initialDistricts }: Props) {
    const [districts, setDistricts] = useState(initialDistricts);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function apply(action: () => Promise<AreaActionResult>): Promise<boolean> {
        setIsBusy(true);
        setError(null);
        const result = await action();
        setIsBusy(false);

        if (!result.success) {
            setError(result.message);
            return false;
        }

        setDistricts(result.data);
        return true;
    }

    const add = (name: string, parentId: string | null) => apply(() => createAreaAction(name, parentId));
    const rename = (id: string, name: string) => apply(() => renameAreaAction(id, name));
    const move = (id: string, direction: "up" | "down") => void apply(() => moveAreaAction(id, direction));
    const remove = (id: string) => void apply(() => deleteAreaAction(id));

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

    const neighborhoodCount = districts.reduce((sum, district) => sum + district.neighborhoods.length, 0);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <p className="text-sm text-gray-600">
                    {districts.length} قضاء / ناحية · {neighborhoodCount} منطقة
                    {isBusy && <Loader2 className="ms-2 inline size-4 animate-spin" />}
                </p>
                <div className="w-full sm:w-96">
                    <AddAreaForm parentId={null} placeholder="اسم قضاء أو ناحية جديدة" disabled={isBusy} onAdd={add} />
                </div>
            </div>

            {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {error}
                </p>
            )}

            <ul className="space-y-2">
                {districts.map((district, index) => {
                    const isOpen = expanded.has(district.id);

                    return (
                        <li key={district.id} className="rounded-xl border bg-white">
                            <div className="p-3">
                                <AreaRow
                                    area={district}
                                    isFirst={index === 0}
                                    isLast={index === districts.length - 1}
                                    busy={isBusy}
                                    deleteWarning={`حذف "${district.name}" مع مناطقه (${district.neighborhoods.length})؟ ستُحذف أسعار التوصيل التي حددتها المطاعم لها. الطلبات السابقة تحتفظ باسم المنطقة وسعرها.`}
                                    onRename={rename}
                                    onMove={move}
                                    onDelete={remove}
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggle(district.id)}
                                        aria-expanded={isOpen}
                                        className="flex w-full items-center gap-2 text-start"
                                    >
                                        <ChevronDown className={`size-4 shrink-0 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                                        <span className="truncate font-semibold">{district.name}</span>
                                        <span className="shrink-0 text-xs text-gray-500">{district.neighborhoods.length} منطقة</span>
                                    </button>
                                </AreaRow>
                            </div>

                            {isOpen && (
                                <div className="space-y-2 border-t bg-gray-50/60 p-3 sm:pr-9">
                                    {district.neighborhoods.length === 0 && (
                                        <p className="text-sm text-gray-500">لا توجد مناطق بعد.</p>
                                    )}
                                    {district.neighborhoods.map((neighborhood, position) => (
                                        <AreaRow
                                            key={neighborhood.id}
                                            area={neighborhood}
                                            isFirst={position === 0}
                                            isLast={position === district.neighborhoods.length - 1}
                                            busy={isBusy}
                                            deleteWarning={`حذف "${neighborhood.name}" من ${district.name}؟ ستُحذف أسعار التوصيل الخاصة بها لدى المطاعم.`}
                                            onRename={rename}
                                            onMove={move}
                                            onDelete={remove}
                                        />
                                    ))}
                                    <AddAreaForm
                                        parentId={district.id}
                                        placeholder={`منطقة جديدة في ${district.name}`}
                                        disabled={isBusy}
                                        onAdd={add}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
