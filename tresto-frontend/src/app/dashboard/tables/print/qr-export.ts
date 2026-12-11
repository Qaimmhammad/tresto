/**
 * Exports the QR sheet as PNG images or a PDF, entirely in the browser.
 *
 * Pages are drawn on a canvas from the QR SVGs already on screen (no DOM screenshot, so Tailwind
 * colours and Arabic shaping are not an issue). Each A4 page becomes one PNG, or one JPEG page of a
 * small hand-written PDF, so no PDF library is needed.
 */

export type ExportTable = { id: string; tableNumber: number };

// A4 at ~150 dpi.
const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN = 70;
const COLS = 3;
const ROWS = 4;
const PER_PAGE = COLS * ROWS;
const QR_SIZE = 250;
const BOX_PAD = 22;
const LABEL_FONT_PX = 46;

const CELL_W = (PAGE_W - MARGIN * 2) / COLS;
const CELL_H = (PAGE_H - MARGIN * 2) / ROWS;

/** Turns the on-screen QR <svg> of a table into an image drawn at the export size. */
function loadQrImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    // Rasterise at the export size so Safari does not upscale a small bitmap.
    clone.setAttribute("width", String(QR_SIZE));
    clone.setAttribute("height", String(QR_SIZE));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const markup = new XMLSerializer().serializeToString(clone);

    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("QR image failed to load"));
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    });
}

async function labelFont(): Promise<string> {
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    // Only weights 400 and 600 of the site font are loaded; 600 avoids a faked bold.
    const font = `600 ${LABEL_FONT_PX}px ${family}`;
    try {
        await document.fonts.load(font, "طاولة 0123456789");
    } catch {
        // Fall back to whatever the browser has; the label still renders.
    }
    return font;
}

function drawDashedBox(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    const r = 28;
    ctx.save();
    ctx.strokeStyle = "#9ca3af";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, r);
    ctx.stroke();
    ctx.restore();
}

/** Draws every page of the sheet and returns one canvas per A4 page. */
export async function renderPages(tables: ExportTable[], root: HTMLElement): Promise<HTMLCanvasElement[]> {
    const font = await labelFont();
    const images = await Promise.all(
        tables.map((table) => {
            const svg = root.querySelector<SVGSVGElement>(`[data-table-id="${CSS.escape(table.id)}"] svg`);
            if (!svg) throw new Error(`QR for table ${table.tableNumber} is missing`);
            return loadQrImage(svg);
        }),
    );

    const pages: HTMLCanvasElement[] = [];
    for (let start = 0; start < tables.length; start += PER_PAGE) {
        const canvas = document.createElement("canvas");
        canvas.width = PAGE_W;
        canvas.height = PAGE_H;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas is not available");

        // Paint white first: JPEG has no transparency and some galleries show PNG transparency as black.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, PAGE_W, PAGE_H);
        ctx.imageSmoothingEnabled = false;

        tables.slice(start, start + PER_PAGE).forEach((table, i) => {
            const index = start + i;
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            // Right-to-left like the printed sheet: the first table sits in the top-right cell.
            const cellX = PAGE_W - MARGIN - (col + 1) * CELL_W;
            const cellY = MARGIN + row * CELL_H;
            const boxSize = QR_SIZE + BOX_PAD * 2;
            const boxX = cellX + (CELL_W - boxSize) / 2;
            const boxY = cellY + 20;

            drawDashedBox(ctx, boxX, boxY, boxSize);
            ctx.drawImage(images[index], boxX + BOX_PAD, boxY + BOX_PAD, QR_SIZE, QR_SIZE);

            ctx.fillStyle = "#000000";
            ctx.font = font;
            ctx.direction = "rtl";
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            ctx.fillText(`طاولة ${table.tableNumber}`, cellX + CELL_W / 2, boxY + boxSize + 22);
        });

        pages.push(canvas);
    }
    return pages;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Image export failed"))), type, quality);
    });
}

export async function pagesToPngFiles(pages: HTMLCanvasElement[], baseName: string): Promise<File[]> {
    return Promise.all(
        pages.map(async (page, i) => {
            const blob = await canvasToBlob(page, "image/png");
            const name = pages.length === 1 ? `${baseName}.png` : `${baseName}-${i + 1}.png`;
            return new File([blob], name, { type: "image/png" });
        }),
    );
}

/**
 * Builds a PDF with one full-page JPEG per A4 page. Everything is assembled as bytes and the xref
 * offsets are byte offsets, so the binary JPEG data is never re-encoded as text.
 */
export async function pagesToPdfFile(pages: HTMLCanvasElement[], fileName: string): Promise<File> {
    const A4_W = 595.28;
    const A4_H = 841.89;
    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [];
    let length = 0;

    const push = (part: string | Uint8Array) => {
        const bytes = typeof part === "string" ? encoder.encode(part) : part;
        chunks.push(bytes);
        length += bytes.length;
    };
    const beginObject = (id: number) => {
        offsets[id] = length;
        push(`${id} 0 obj\n`);
    };

    // Header; the second line's high bytes mark the file as binary.
    push("%PDF-1.4\n");
    push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    // Object ids: 1 catalog, 2 page tree, then (page, contents, image) for each page.
    const pageId = (i: number) => 3 + i * 3;
    const objectCount = 2 + pages.length * 3;

    beginObject(1);
    push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    beginObject(2);
    const kids = pages.map((_, i) => `${pageId(i)} 0 R`).join(" ");
    push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`);

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const jpeg = new Uint8Array(await (await canvasToBlob(page, "image/jpeg", 0.92)).arrayBuffer());
        const id = pageId(i);
        const content = `q ${A4_W} 0 0 ${A4_H} 0 0 cm /Im0 Do Q`;

        beginObject(id);
        push(
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] ` +
                `/Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>\nendobj\n`,
        );

        beginObject(id + 1);
        push(`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream\nendobj\n`);

        beginObject(id + 2);
        push(
            `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
                `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
        );
        push(jpeg);
        push("\nendstream\nendobj\n");
    }

    const xrefOffset = length;
    let xref = `xref\n0 ${objectCount + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= objectCount; id++) {
        xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
    }
    push(xref);
    push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    return new File(chunks as BlobPart[], fileName, { type: "application/pdf" });
}

function downloadFile(file: File) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    // iOS reads the blob after click() returns, so keep the URL alive for a while.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Saves the files on the device. On phones and tablets, several files go through the share sheet where it can take them
 * (iOS blocks several downloads from one tap, and the sheet can save straight to Photos); anything
 * else is a normal download.
 */
export async function saveFiles(files: File[]): Promise<void> {
    // Desktop browsers (e.g. Chrome on Windows) also offer a share sheet; there a plain download is expected.
    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
    if (
        isTouchDevice &&
        files.length > 1 &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files })
    ) {
        try {
            await navigator.share({ files });
            return;
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return; // user closed the sheet
            // NotAllowedError (the tap expired while generating) and others: fall back to downloads.
        }
    }

    for (let i = 0; i < files.length; i++) {
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 400));
        downloadFile(files[i]);
    }
}
