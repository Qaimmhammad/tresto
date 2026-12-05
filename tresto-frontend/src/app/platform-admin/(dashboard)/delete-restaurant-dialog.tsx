"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { deleteRestaurantAction } from "../actions";
import { inputClassName } from "../platform-helpers";

type DeleteRestaurantDialogProps = {
    restaurant: { id: string; name: string; slug: string } | null;
    onOpenChange: (open: boolean) => void;
    /** Where to go after deleting (the detail page goes back to the list). */
    redirectTo?: string;
};

/**
 * Permanent deletion; the slug must be typed to confirm.
 */
export default function DeleteRestaurantDialog({
    restaurant,
    onOpenChange,
    redirectTo,
}: DeleteRestaurantDialogProps) {
    const router = useRouter();
    const [confirmation, setConfirmation] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    function close(open: boolean) {
        if (!open) {
            setConfirmation("");
            setError(null);
        }

        onOpenChange(open);
    }

    async function handleDelete() {
        if (!restaurant) {
            return;
        }

        setIsDeleting(true);
        setError(null);

        const result = await callAction(() => deleteRestaurantAction(restaurant.id, confirmation.trim()));

        setIsDeleting(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        close(false);

        if (redirectTo) {
            router.replace(redirectTo);
        }

        router.refresh();
    }

    return (
        <Dialog open={restaurant !== null} onOpenChange={close}>
            <DialogContent dir="rtl" className="sm:max-w-md">
                <DialogHeader className="pr-8 text-right">
                    <DialogTitle>حذف المطعم «{restaurant?.name}» نهائياً</DialogTitle>
                    <DialogDescription>
                        سيتم حذف المطعم وجميع فروعه وموظفيه ووجباته وطاولاته وطلباته وعروضه وصوره بشكل نهائي ولا
                        يمكن التراجع عن ذلك.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-2">
                    <label htmlFor="confirm-slug" className="block text-sm">
                        للتأكيد، اكتب رابط المطعم:{" "}
                        <span className="font-mono font-semibold" dir="ltr">
                            {restaurant?.slug}
                        </span>
                    </label>
                    <input
                        id="confirm-slug"
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        className={inputClassName}
                        dir="ltr"
                        autoComplete="off"
                    />
                    {error && <p className="text-sm text-red-600">{error}</p>}
                </div>

                <DialogFooter className="gap-2">
                    <button
                        type="button"
                        onClick={() => close(false)}
                        disabled={isDeleting}
                        className="rounded-lg border px-4 py-2 text-sm"
                    >
                        إلغاء
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isDeleting || confirmation.trim() !== restaurant?.slug}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                    >
                        {isDeleting ? "جارٍ الحذف..." : "حذف نهائي"}
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
