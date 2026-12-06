import { getTablesAction } from "../actions";
import { AddTablesForm } from "./AddTablesFrom";

export default async function AddTablesPage() {
    const tables = await getTablesAction();

    return (
        <div className="mx-auto w-full max-w-[1192px] space-y-6 px-4 py-6 sm:px-6 lg:px-8" dir="rtl">
            <div>
                <h1 className="text-2xl font-semibold sm:text-[30px]">إضافة طاولات</h1>
                <p className="text-sm text-muted-foreground">تحديد إجمالي عدد الطاولات المطلوب تواجدها في المطعم</p>
            </div>

            <div className="max-w-[820px]">
                <AddTablesForm currentCount={tables.length} />
            </div>
        </div>
    );
}