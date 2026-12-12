"use client";

import Table from "@/models/table-model";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, CheckSquare, Square } from "lucide-react";

type Props = {
    table: Table;
    isSelected?: boolean;
    onToggleSelect?: (id: string) => void;
    selectable?: boolean;
};

export function TableCard({ table, isSelected = false, onToggleSelect, selectable = false }: Props) {
    const qrUrl = table.qr_code || "";

    return (
        <div className={`rounded-[18px] border border-ui-line bg-white p-6 text-ui-ink transition-all ${isSelected ? "ring-2 ring-ui-accent border-ui-accent" : ""}`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    {selectable && onToggleSelect && (
                        <button
                            type="button"
                            onClick={() => onToggleSelect(table.id)}
                            aria-label={`${isSelected ? "إلغاء تحديد" : "تحديد"} طاولة ${table.tableNumber}`}
                            aria-pressed={isSelected}
                            className="text-muted-foreground hover:text-primary transition-colors"
                        >
                            {isSelected ? <CheckSquare className="w-5 h-5 text-primary" /> : <Square className="w-5 h-5" />}
                        </button>
                    )}
                    <span className="font-semibold text-lg">طاولة {table.tableNumber}</span>
                </div>
                <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-available-bg px-3 text-xs font-semibold text-ui-positive">
                    متاحة
                </span>
            </div>

            <div className="flex flex-col items-center justify-center p-4 mb-4 rounded-[14px] border border-ui-line bg-ui-menu-bg">
                {qrUrl ? (
                    <QRCodeSVG value={qrUrl} size={110} level="M" />
                ) : (
                    <div className="w-27.5 h-27.5 bg-muted animate-pulse rounded" />
                )}
                <span className="text-xs text-muted-foreground mt-2 dir-ltr">/t/{table.id.substring(0, 8)}...</span>
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
                <span className="flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5" /> رمز QR جاهز
                </span>
            </div>
        </div>
    );
}