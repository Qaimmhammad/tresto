"use server";

import { revalidatePath } from "next/cache";
import serverFetch from "@/api/server-client";
import Table from "@/models/table-model";
import { apiErrorMessage } from "@/helpers/api-error-message";

type ApiTable = { id: string; branch_id: string; table_number: number | string; qr_code: string };

/** The API sends snake_case columns; the pages use the Table model's names. */
export async function getTablesAction(): Promise<Table[]> {
    try {
        const response = await serverFetch<{ data?: ApiTable[] }>("/dashboard/tables");
        return (response?.data ?? []).map((table) => ({
            id: table.id,
            branchId: table.branch_id,
            tableNumber: Number(table.table_number),
            qr_code: table.qr_code,
        }));
    } catch {
        return [];
    }
}

export async function setTableCountAction(count: number, branchId: string): Promise<{ success: boolean; message?: string }> {
    try {
        const response = await serverFetch<Table[]>("/tables/bulk", {
            method: "POST",
            body: JSON.stringify({ 
                count ,
                branch_id: branchId
            }),
        });

        if (response) {
            revalidatePath("/dashboard/tables");
            return { success: true };
        }

        return { success: false, message: "حدث خطأ أثناء تحديث عدد الطاولات." };
    } catch (error) {
        console.error("Failed to set table count:", error);
        return {
            success: false,
            message: apiErrorMessage(error, {
                fields: { count: "عدد الطاولات", branch_id: "الفرع" },
                messages: {
                    "Tables should be managed from a branch manager account.":
                        "إدارة الطاولات تتم من حساب مدير الفرع.",
                },
            }),
        };
    }
}