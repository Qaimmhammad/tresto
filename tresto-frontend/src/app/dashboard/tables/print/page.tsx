import { getTablesAction } from "../actions";
import { PrintSheet } from "./PrintSheet";
import { getBranchesAction } from "../../branches/action";

type Props = {
    searchParams: Promise<{ ids?: string | string[] }>;
};

/**
 * Printable QR sheet. The URL only carries table ids, so the real tables are loaded here to label
 * each QR with its actual table number and to encode the same qr_code link shown on the cards.
 */
export default async function PrintTablesPage({ searchParams }: Props) {
    const { ids: idsParam } = await searchParams;
    const raw = Array.isArray(idsParam) ? idsParam.join(",") : idsParam ?? "";
    const ids = new Set(raw.split(",").map((id) => id.trim()).filter(Boolean));

    const [allTables, branches] = ids.size === 0
        ? [[], []]
        : await Promise.all([getTablesAction(), getBranchesAction().catch(() => [])]);

    // Each branch numbers its tables from 1, so keep every branch's tables together (in branch
    // order), then by number. Branch names are not printed on the sheet.
    const branchRank = new Map((branches ?? []).map((branch, index) => [branch.id, index]));
    const rank = (branchId: string) => branchRank.get(branchId) ?? branchRank.size;
    const tables = allTables
        .filter((table) => ids.has(table.id))
        .sort((a, b) => rank(a.branchId) - rank(b.branchId) || a.tableNumber - b.tableNumber);

    if (tables.length === 0) {
        return (
            <div className="p-8 text-center text-muted-foreground" dir="rtl">
                لم يتم تحديد أي طاولات للطباعة.
            </div>
        );
    }

    return <PrintSheet tables={tables} />;
}
