import Link from "next/link";

export const metadata = {
    title: "الصفحة غير موجودة",
};

/** Arabic 404 page (wrong link, deleted meal, unknown restaurant...). */
export default function NotFound() {
    return (
        <main dir="rtl" className="flex min-h-[60vh] items-center justify-center bg-gray-50 px-4 py-16">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
                <p className="text-4xl font-extrabold text-primary">404</p>
                <h1 className="mt-2 text-xl font-extrabold text-gray-950">الصفحة غير موجودة</h1>
                <p className="mt-2 text-sm font-medium text-gray-600">
                    الرابط الذي فتحته غير صحيح أو أن هذه الصفحة لم تعد موجودة.
                </p>
                <Link
                    href="/"
                    className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white"
                >
                    الصفحة الرئيسية
                </Link>
            </div>
        </main>
    );
}
