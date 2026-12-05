"use client";

/**
 * Last-resort error screen, used only when the root layout itself fails. It replaces the
 * whole document, so it carries its own styles.
 */
export default function GlobalError({
    error,
    retry,
}: {
    error: Error & { digest?: string };
    retry: () => void;
}) {
    return (
        <html lang="ar" dir="rtl">
            <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f9fafb" }}>
                <title>حدث خطأ</title>
                <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
                    <div role="alert" style={{ maxWidth: 420, width: "100%", background: "#fff", border: "1px solid #fecaca", borderRadius: 16, padding: 24, textAlign: "center" }}>
                        <h1 style={{ fontSize: 20, margin: 0, color: "#111827" }}>تعذر تحميل الموقع</h1>
                        <p style={{ fontSize: 14, color: "#4b5563", marginTop: 8 }}>
                            حدثت مشكلة مؤقتة. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.
                        </p>
                        {error.digest && (
                            <p dir="ltr" style={{ fontSize: 12, color: "#9ca3af" }}>{error.digest}</p>
                        )}
                        <button
                            type="button"
                            onClick={() => retry()}
                            style={{ marginTop: 12, background: "#B42318", color: "#fff", border: 0, borderRadius: 12, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}
                        >
                            حاول مرة أخرى
                        </button>
                    </div>
                </main>
            </body>
        </html>
    );
}
