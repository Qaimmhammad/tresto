"use client";

import { Printer } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
    tableIds: string[];
};

/** Opens the printable QR sheet for every table (the selection bar prints a subset). */
export function PrintButton({ tableIds }: Props) {
    const router = useRouter();

    const handlePrint = () => {
        if (tableIds.length === 0) return;
        router.push(`/dashboard/tables/print?ids=${encodeURIComponent(tableIds.join(","))}`);
    };

    return (
        <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold border rounded-lg hover:bg-accent transition-colors print:hidden"
        >
            <Printer className="w-4 h-4" />
            طباعة أو تحميل رموز QR
        </button>
    );
}
