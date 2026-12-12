"use client";

import { useState } from "react";
import  Table  from "@/models/table-model";
import { TableCard } from "./TableCard";
import { Printer, CheckSquare, Square } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
    initialTables: Table[];
    /** Branch id → name. With more than one branch the tables are shown under each branch. */
    branchNames?: Record<string, string>;
};

export function TablesListClient({ initialTables, branchNames = {} }: Props) {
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

    // One group per branch, in the order the branches were created; the branch name is shown once,
    // as the group's heading, not on every table.
    const branchOrder = Object.keys(branchNames);
    const groups = Object.values(
        initialTables.reduce<Record<string, { branchId: string; name: string | null; tables: Table[] }>>((all, table) => {
            const group = (all[table.branchId] ??= { branchId: table.branchId, name: branchNames[table.branchId] ?? null, tables: [] });
            group.tables.push(table);
            return all;
        }, {}),
    ).sort((a, b) => {
        const rank = (id: string) => (branchOrder.indexOf(id) === -1 ? branchOrder.length : branchOrder.indexOf(id));
        return rank(a.branchId) - rank(b.branchId);
    });
    const showBranches = groups.length > 1 || Object.keys(branchNames).length > 1;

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

            {groups.map((group) => (
                <section key={group.branchId} aria-label={group.name ?? undefined} className="space-y-3">
                    {showBranches && (
                        <h2 className="text-lg font-semibold">
                            {group.name ?? "فرع غير معروف"}
                            <span className="mr-2 text-sm font-normal text-ui-muted">
                                ({group.tables.length.toLocaleString("en-US")} طاولة)
                            </span>
                        </h2>
                    )}
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        {group.tables.map((table) => (
                            <TableCard
                                key={table.id}
                                table={table}
                                selectable
                                isSelected={selectedIds.includes(table.id)}
                                onToggleSelect={toggleSelect}
                            />
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}