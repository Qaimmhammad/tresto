"use client";

import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, FileDown, ImageDown, Loader2, Printer } from "lucide-react";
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

    const optionClass = "flex flex-col gap-4 rounded-2xl border-2 border-gray-200 p-5";
    const buttonClass =
        "inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <div className="p-6 bg-white text-black min-h-screen print:min-h-0 print:p-[12mm]" dir="rtl">
            {/* A zero page margin stops the browser printing its own date, title, URL and page numbers;
                the sheet's own padding keeps the QR codes off the paper edge instead. */}
            <style>{`@page { margin: 0; }`}</style>
            <div className="mb-8 print:hidden">
                <h1 className="text-xl font-semibold">رموز QR للطاولات ({tables.length} رمز)</h1>
                <p className="mt-1 text-sm text-gray-600">اختر طريقة الحصول على الرموز: اطبعها مباشرة، أو حمّلها على جهازك.</p>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <section className={optionClass}>
                        <div className="flex items-start gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                                <Printer className="size-6" />
                            </span>
                            <div>
                                <h2 className="text-lg font-semibold">الخيار 1: طباعة</h2>
                                <p className="text-sm text-gray-600">ترسل الرموز مباشرة إلى الطابعة المتصلة بجهازك.</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className={`${buttonClass} w-full bg-black text-white hover:bg-gray-800`}
                        >
                            <Printer className="w-4 h-4" />
                            طباعة الآن
                        </button>
                    </section>

                    <section className={optionClass}>
                        <div className="flex items-start gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                                <Download className="size-6" />
                            </span>
                            <div>
                                <h2 className="text-lg font-semibold">الخيار 2: تحميل على الجهاز</h2>
                                <p className="text-sm text-gray-600">
                                    احفظ الرموز على هاتفك أو حاسوبك لطباعتها لاحقاً أو إرسالها لمطبعة.
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => handleExport("image")}
                                disabled={exporting !== null}
                                className={`${buttonClass} flex-1 border-2 border-black hover:bg-gray-100`}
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
                                className={`${buttonClass} flex-1 border-2 border-black hover:bg-gray-100`}
                            >
                                {exporting === "pdf" ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <FileDown className="w-4 h-4" />
                                )}
                                تحميل PDF
                            </button>
                        </div>
                        {exporting && <p className="text-sm text-gray-600">جارٍ تجهيز الملف...</p>}
                        {exportError && <p className="text-sm text-red-600">{exportError}</p>}
                    </section>
                </div>

                <h2 className="mt-8 text-base font-semibold text-gray-700">معاينة الرموز</h2>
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
