"use client";

import { useState } from "react";
import  Table  from "@/models/table-model";
import { TableCard } from "./TableCard";
import { Printer, CheckSquare, Square } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
    initialTables: Table[];
};

export function TablesListClient({ initialTables }: Props) {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const router = useRouter();

    const toggleSelect = (id: string) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === initialTables.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(initialTables.map((t) => t.id));
        }
    };

    const handlePrintSelected = () => {
        if (selectedIds.length === 0) return;
        const query = selectedIds.join(",");
        router.push(`/dashboard/tables/print?ids=${encodeURIComponent(query)}`);
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between rounded-[14px] border border-ui-line bg-white p-3 text-sm">
                <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                    {selectedIds.length === initialTables.length ? (
                        <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                        <Square className="w-4 h-4" />
                    )}
                    <span>تحديد الكل ({initialTables.length})</span>
                </button>

                {selectedIds.length > 0 && (
                    <button
                        type="button"
                        onClick={handlePrintSelected}
                        className="flex h-[38px] items-center gap-2 rounded-[10px] bg-ui-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9a1e14]"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        طباعة أو تحميل المحدد ({selectedIds.length})
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {initialTables.map((table) => (
                    <TableCard
                        key={table.id}
                        table={table}
                        selectable
                        isSelected={selectedIds.includes(table.id)}
                        onToggleSelect={toggleSelect}
                    />
                ))}
            </div>
        </div>
    );
}