"use client";

import { Printer } from "lucide-react";

/** Prints the order (the sidebar, header and status buttons are hidden when printing). */
export default function PrintOrderButton() {
    return (
        <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold text-ui-ink transition hover:border-ui-accent/40"
        >
            <Printer className="h-4 w-4" strokeWidth={1.7} />
            طباعة الطلب
        </button>
    );
}
