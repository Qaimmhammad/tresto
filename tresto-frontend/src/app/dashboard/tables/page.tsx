import Link from "next/link";
import { getTablesAction } from "./actions";
import { Plus, Utensils } from "lucide-react";
import { TablesListClient } from "./TablesListClient";
import { PrintButton } from "./PrintButton";
import { getBranchesAction } from "../branches/action";

export default async function TablesPage() {
    const [tables, branches] = await Promise.all([
        getTablesAction(),
        getBranchesAction().catch(() => []),
    ]);
    const sortedTables = [...tables].sort((a, b) => a.tableNumber - b.tableNumber);
    // Each branch numbers its tables from 1, so with several branches the list is grouped by branch.
    const branchNames = Object.fromEntries((branches ?? []).map((branch) => [branch.id, branch.name]));

    return (
        <div className="mx-auto w-full max-w-[1192px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 print:p-0" dir="rtl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
                <div>
                    <h1 className="text-2xl font-semibold sm:text-[30px]">الطاولات</h1>
                    <p className="text-sm text-muted-foreground">إدارة طاولات المطعم وإنشاء رموز QR الخاصة بالطلبات</p>
                </div>
                <div className="flex items-center gap-3">
                    {sortedTables.length > 0 && <PrintButton tableIds={sortedTables.map((table) => table.id)} />}
                    <Link
                        href="/dashboard/tables/add"
                        className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#9a1e14]"
                    >
                        <Plus className="w-4 h-4" />
                        إضافة طاولات
                    </Link>
                </div>
            </div>

            {sortedTables.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-ui-line bg-white print:hidden">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-primary">
                        <Utensils className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-semibold mb-1">لا توجد طاولات بعد</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mb-6">
                        أدخل عدد الطاولات الموجودة في مطعمك وسيتم إنشاؤها تلقائياً.
                    </p>
                    <Link
                        href="/dashboard/tables/add"
                        className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#9a1e14]"
                    >
                        <Plus className="w-4 h-4" />
                        إضافة طاولات
                    </Link>
                </div>
            ) : (
                <TablesListClient initialTables={sortedTables} branchNames={branchNames} />
            )}
        </div>
    );
}