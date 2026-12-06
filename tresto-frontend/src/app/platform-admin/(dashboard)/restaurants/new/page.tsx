import Link from "next/link";
import { ArrowRight } from "lucide-react";
import NewRestaurantForm from "./new-restaurant-form";

export default function NewPlatformRestaurantPage() {
    return (
        <div className="mx-auto max-w-2xl space-y-4">
            <Link href="/platform-admin" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-primary">
                <ArrowRight className="size-4" />
                العودة إلى قائمة المطاعم
            </Link>

            <div>
                <h1 className="text-2xl font-semibold">إضافة مطعم جديد</h1>
                <p className="text-sm text-gray-600">
                    ينشئ المطعم مع حساب مديره. يمكن للمدير لاحقاً رفع الشعار وتعديل الواجهة من لوحة التحكم.
                </p>
            </div>

            <NewRestaurantForm />
        </div>
    );
}
