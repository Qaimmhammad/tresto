
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Trash2 } from "lucide-react";

import MealModel, { MealOption } from "@/models/meal-model";
import {
    updateMealAction,
    updateMealAvailabilityAction,
    uploadMealImageAction,
} from "../actions";
import { CONNECTION_ERROR_MESSAGE } from "@/helpers/action-result";

import { getCategoriesAction } from "../categories-actions";
import { IMAGE_INPUT_ACCEPT, prepareImageForUpload } from "@/helpers/prepare-image";
import type Category from "@/models/category-model";
import { UpdateMealPayload } from "@/api/meals/meals";
import { Button } from "@/components/ui/button";

type Props = {
    meal: MealModel;
};

export default function UpdateMealClient({ meal }: Props) {
    const router = useRouter();

    const [form, setForm] = useState<MealModel>({
        ...meal,
        options: meal.options ?? [],
    });

    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageError, setImageError] = useState("");
    const [isProcessingImage, setIsProcessingImage] = useState(false);

    const imageInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(false);
    const [availabilityLoading, setAvailabilityLoading] = useState(false);
    const [error, setError] = useState("");

    // Categories the meal can be moved to (same restaurant; the backend re-checks ownership).
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const [categoriesError, setCategoriesError] = useState(false);

    useEffect(() => {
        let isCancelled = false;

        getCategoriesAction()
            .then((data) => {
                if (!isCancelled) {
                    setCategories(data);
                }
            })
            .catch((err) => {
                console.error("Failed to fetch categories:", err);

                if (!isCancelled) {
                    setCategoriesError(true);
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingCategories(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, []);

    function updateField<K extends keyof MealModel>(
        key: K,
        value: MealModel[K]
    ) {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));
    }

    useEffect(() => {
        if (!selectedImage) {
            setImagePreview(null);
            return;
        }

        const previewUrl = URL.createObjectURL(selectedImage);

        setImagePreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [selectedImage]);

    const displayedImage = imagePreview ?? (
        removeImage ? null : form.imageUrl
    );

    async function handleImageChange(
        e: React.ChangeEvent<HTMLInputElement>
    ) {
        const original = e.target.files?.[0];
        // Clear the input so picking the same file again after an error still fires onChange.
        e.target.value = "";

        if (!original) return;

        setImageError("");
        setIsProcessingImage(true);

        try {
            const prepared = await prepareImageForUpload(original);

            if ("error" in prepared) {
                setImageError(prepared.error);
                return;
            }

            setSelectedImage(prepared.file);
            setRemoveImage(false);
        } finally {
            setIsProcessingImage(false);
        }
    }

    function handleRemoveImage() {
        setSelectedImage(null);
        setRemoveImage(true);

        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
    }

    function addOption() {
        setForm((prev) => ({
            ...prev,
            options: [
                ...prev.options,
                {
                    name: "",
                    price: 0,
                },
            ],
        }));
    }

    function updateOption(
        index: number,
        field: keyof MealOption,
        value: string | number
    ) {
        setForm((prev) => ({
            ...prev,
            options: prev.options.map((option, i) =>
                i === index
                    ? { ...option, [field]: value }
                    : option
            ),
        }));
    }

    function deleteOption(index: number) {
        setForm((prev) => ({
            ...prev,
            options: prev.options.filter(
                (_, i) => i !== index
            ),
        }));
    }

    async function toggleAvailability() {
        const isAvailable = !form.isAvailable;

        setAvailabilityLoading(true);
        setError("");

        try {
            // Dedicated endpoint: sends only the flag, never the rest of the meal.
            const result = await updateMealAvailabilityAction(String(form.id), isAvailable);

            if (!result.success) {
                setError(result.message);
                return;
            }

            // Update just this field, so unsaved edits elsewhere in the form are kept.
            updateField("isAvailable", isAvailable);
        } catch (err) {
            console.error("Failed to update meal availability:", err);
            setError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setAvailabilityLoading(false);
        }
    }

    async function handleSubmit(
        e: React.FormEvent<HTMLFormElement>
    ) {
        e.preventDefault();

        setLoading(true);
        setError("");

        try {
            const payload: UpdateMealPayload = {
                categoryId: form.categoryId,
                name: form.name,
                description: form.description,
                price: form.price,
                isAvailable: form.isAvailable,
                options: form.options,
            };

            if (selectedImage) {
                const upload = await uploadMealImageAction(selectedImage);

                if (!upload.success) {
                    setError(upload.message);
                    return;
                }

                payload.imageUrl = upload.data;
            }

            if (removeImage) {
                payload.removeImage = true;
            }

            const result = await updateMealAction(String(form.id), payload);

            if (!result.success) {
                setError(result.message);
                return;
            }

            router.push("/dashboard/meals");
            router.refresh();
        } catch (err) {
            console.error("Failed to update meal:", err);
            setError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-[1128px] space-y-6">

            <div className="flex items-center gap-3">
                <Button
                    variant="outline"
                    size="icon"
                    type="button"
                    onClick={() => router.back()}
                >
                    <ArrowRight className="h-4 w-4" />
                </Button>

                <div>
                    <h1 className="text-2xl font-semibold">
                        تعديل الوجبة
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        تعديل معلومات الوجبة والإضافات
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                <label className="block text-sm font-semibold">
                    صورة الوجبة
                </label>

                {displayedImage ? (
                    <div className="space-y-2">
                        <img
                            src={displayedImage}
                            alt={form.name}
                            className="h-40 w-40 rounded-lg border object-cover"
                        />

                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={handleRemoveImage}
                        >
                            <Trash2 className="ml-2 h-4 w-4" />
                            حذف الصورة
                        </Button>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        لا توجد صورة لهذه الوجبة
                    </p>
                )}

                <input
                    ref={imageInputRef}
                    type="file"
                    accept={IMAGE_INPUT_ACCEPT}
                    onChange={handleImageChange}
                    disabled={isProcessingImage}
                    className="block w-full text-sm file:ml-3 file:rounded-[10px] file:border-0 file:bg-muted file:px-3 file:py-2"
                />

                {isProcessingImage && (
                    <p className="text-sm text-muted-foreground">
                        جاري تجهيز الصورة...
                    </p>
                )}

                {imageError && (
                    <p className="text-sm text-destructive">
                        {imageError}
                    </p>
                )}
            </div>


            <form
                onSubmit={handleSubmit}
                className="space-y-6"
            >
                {/* Meal information */}
                <section className="space-y-4 rounded-xl border bg-card p-5">

                    <h2 className="font-semibold">
                        معلومات الوجبة
                    </h2>

                    <div>
                        <label className="mb-2 block text-sm font-semibold">
                            اسم الوجبة
                        </label>

                        <input
                            value={form.name}
                            onChange={(e) =>
                                updateField("name", e.target.value)
                            }
                            required
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold">
                            الوصف
                        </label>

                        <textarea
                            value={form.description ?? ""}
                            onChange={(e) =>
                                updateField("description", e.target.value)
                            }
                            rows={3}
                            className="w-full rounded-md border bg-background p-3 text-sm"
                        />
                    </div>

                    <div>
                        <label htmlFor="meal-category" className="mb-2 block text-sm font-semibold">
                            الفئة
                        </label>

                        <select
                            id="meal-category"
                            value={form.categoryId ?? ""}
                            onChange={(e) =>
                                updateField("categoryId", e.target.value)
                            }
                            // Until the list loads, keep the current category so saving never clears it.
                            disabled={isLoadingCategories || categoriesError}
                            required
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoadingCategories && (
                                <option value={form.categoryId ?? ""}>
                                    جاري تحميل الفئات...
                                </option>
                            )}

                            {!isLoadingCategories && !categories.some((category) => category.id === form.categoryId) && (
                                <option value="">اختر فئة</option>
                            )}

                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        {categoriesError && (
                            <p className="mt-1 text-xs text-destructive">
                                تعذر تحميل الفئات، لا يمكن تغيير الفئة الآن. باقي التعديلات تُحفظ عادي.
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="meal-price" className="mb-2 block text-sm font-semibold">
                            السعر <span className="font-normal text-muted-foreground">(د.ع)</span>
                        </label>

                        <input
                            id="meal-price"
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={form.price}
                            onChange={(e) =>
                                updateField(
                                    "price",
                                    Number(e.target.value)
                                )
                            }
                            required
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                        <div>
                            <p className="text-sm font-semibold">
                                حالة الوجبة
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {form.isAvailable
                                    ? "الوجبة متوفرة للطلب"
                                    : "الوجبة غير متوفرة"}
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant={form.isAvailable ? "destructive" : "default"}
                            size="sm"
                            disabled={availabilityLoading || loading}
                            onClick={toggleAvailability}
                        >
                            {availabilityLoading
                                ? "جارٍ التحديث..."
                                : form.isAvailable
                                    ? "إيقاف التوفر"
                                    : "تفعيل التوفر"}
                        </Button>
                    </div>

                </section>

                {/* Meal options */}
                <section className="space-y-4 rounded-xl border bg-card p-5">

                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-semibold">
                                الإضافات
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                مثل مضاعفة اللحم أو الجبن. السعر الإضافي يُضاف إلى سعر الوجبة، واكتب 0 إذا كانت مجانية.
                            </p>
                        </div>

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={addOption}
                        >
                            <Plus className="ml-2 h-4 w-4" />
                            إضافة
                        </Button>
                    </div>

                    {form.options.length === 0 ? (
                        <p className="py-5 text-center text-sm text-muted-foreground">
                            لا توجد إضافات لهذه الوجبة
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {form.options.map((option, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-2"
                                >
                                    <input
                                        value={option.name}
                                        onChange={(e) =>
                                            updateOption(
                                                index,
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        placeholder="اسم الإضافة"
                                        required
                                        className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
                                    />

                                    <div className="relative w-32 shrink-0">
                                    <input
                                        type="number"
                                        min="0"
                                        step="250"
                                        inputMode="numeric"
                                        dir="ltr"
                                        aria-label={`السعر الإضافي للإضافة ${index + 1} بالدينار`}
                                        value={option.price}
                                        onChange={(e) =>
                                            updateOption(
                                                index,
                                                "price",
                                                Number(e.target.value)
                                            )
                                        }
                                        onFocus={(e) => {
                                            if (Number(e.target.value) === 0) {
                                                updateOption(index, "price", "");
                                            }
                                        }}
                                        placeholder="السعر الإضافي"
                                        required
                                        className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm"
                                    />
                                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                        د.ع
                                    </span>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            deleteOption(index)
                                        }
                                        className="shrink-0 text-destructive"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}

                </section>

                {error && (
                    <p className="text-sm text-destructive">
                        {error}
                    </p>
                )}

                <div className="flex gap-3">
                    <Button
                        type="submit"
                        disabled={loading || availabilityLoading || isProcessingImage}
                        className="flex-1"
                    >
                        {loading
                            ? "جارٍ الحفظ..."
                            : "حفظ التعديلات"}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push("/dashboard/meals")}
                    >
                        إلغاء
                    </Button>
                </div>

            </form>
        </div>
    );
}
