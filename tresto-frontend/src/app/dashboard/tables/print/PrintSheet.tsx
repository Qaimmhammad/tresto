"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { FileDown, ImageDown, Loader2 } from "lucide-react";
import Table from "@/models/table-model";
import { SITE_URL } from "../../../../../constants";
import { pagesToPdfFile, pagesToPngFiles, renderPages, saveFiles } from "./qr-export";

type Props = {
    tables: Table[];
};

type ExportKind = "image" | "pdf";

const FILE_BASE_NAME = "eatro-qr-tables";

export function PrintSheet({ tables }: Props) {
    const sheetRef = useRef<HTMLDivElement>(null);
    const [exporting, setExporting] = useState<ExportKind | null>(null);
    const [exportError, setExportError] = useState<string | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            window.print();
        }, 600);
        return () => clearTimeout(timer);
    }, []);

    const handleExport = async (kind: ExportKind) => {
        if (!sheetRef.current || exporting) return;
        setExporting(kind);
        setExportError(null);
        try {
            const pages = await renderPages(tables, sheetRef.current);
            const files =
                kind === "pdf"
                    ? [await pagesToPdfFile(pages, `${FILE_BASE_NAME}.pdf`)]
                    : await pagesToPngFiles(pages, FILE_BASE_NAME);
            await saveFiles(files);
        } catch (error) {
            console.error("QR export failed:", error);
            setExportError("تعذّر تجهيز الملف. حاول مرة أخرى.");
        } finally {
            setExporting(null);
        }
    };

    const buttonClass =
        "inline-flex items-center justify-center gap-2 px-4 py-2 border border-black rounded-lg font-semibold text-sm hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <div className="p-6 bg-white text-black min-h-screen print:min-h-0 print:p-[12mm]" dir="rtl">
            {/* A zero page margin stops the browser printing its own date, title, URL and page numbers;
                the sheet's own padding keeps the QR codes off the paper edge instead. */}
            <style>{`@page { margin: 0; }`}</style>
            <div className="mb-8 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-semibold">جاهز للطباعة ({tables.length} رمز QR)</h1>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleExport("image")}
                            disabled={exporting !== null}
                            className={buttonClass}
                        >
                            {exporting === "image" ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <ImageDown className="w-4 h-4" />
                            )}
                            تحميل كصورة
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport("pdf")}
                            disabled={exporting !== null}
                            className={buttonClass}
                        >
                            {exporting === "pdf" ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <FileDown className="w-4 h-4" />
                            )}
                            تحميل PDF
                        </button>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="px-5 py-2 bg-black text-white rounded-lg font-semibold text-sm hover:bg-gray-800 transition-colors"
                        >
                            طباعة الآن
                        </button>
                    </div>
                </div>
                {exportError && <p className="mt-3 text-sm text-red-600">{exportError}</p>}
            </div>

            <div
                ref={sheetRef}
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-8 print:grid-cols-3 print:gap-6"
            >
                {tables.map((table) => {
                    // Same link the table card shows; fall back to the /t/{id} form if it is missing.
                    const qrUrl = table.qr_code || `${SITE_URL}/t/${table.id}`;

                    return (
                        <div
                            key={table.id}
                            data-table-id={table.id}
                            className="flex flex-col items-center justify-center p-2 break-inside-avoid"
                        >
                            <div className="p-4 border-2 border-dashed border-gray-400 rounded-2xl flex items-center justify-center bg-white">
                                <QRCodeSVG value={qrUrl} size={150} level="M" />
                            </div>

                            <span className="text-2xl font-bold mt-3 text-black">
                                طاولة {table.tableNumber}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
