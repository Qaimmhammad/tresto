"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowRight,
    ImagePlus,
    Loader2,
    Plus,
    Trash2,
    Utensils,
    X,
} from "lucide-react";

import type Category from "@/models/category-model";
import { createMealAction, uploadMealImageAction } from "../actions";
import { CONNECTION_ERROR_MESSAGE } from "@/helpers/action-result";
import { getCategoriesAction } from "../categories-actions";
import { IMAGE_INPUT_ACCEPT, prepareImageForUpload } from "@/helpers/prepare-image";

type MealOption = {
    key: string;
    value: string;
};

export default function AddMealPage() {
    const router = useRouter();

    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);

    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");

    const [image, setImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageError, setImageError] = useState("");
    const [isProcessingImage, setIsProcessingImage] = useState(false);

    const [options, setOptions] = useState<MealOption[]>([
        {
            key: "",
            value: "",
        },
    ]);

    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        async function fetchCategories() {
            try {
                const data = await getCategoriesAction();
                setCategories(data);
            } catch (error) {
                console.error("Failed to fetch categories:", error);
                setError("فشل تحميل الفئات.");
            } finally {
                setIsLoadingCategories(false);
            }
        }

        fetchCategories();
    }, []);

    async function handleImageChange(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const original = event.target.files?.[0];
        // Clear the input so picking the same file again after an error still fires onChange.
        event.target.value = "";

        if (!original) {
            return;
        }

        setImageError("");
        setIsProcessingImage(true);

        try {
            const prepared = await prepareImageForUpload(original);

            if ("error" in prepared) {
                setImageError(prepared.error);
                return;
            }

            setImage(prepared.file);

            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }

            setImagePreview(URL.createObjectURL(prepared.file));
        } finally {
            setIsProcessingImage(false);
        }
    }

    function removeImage() {
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(null);
        setImagePreview(null);
    }

    function addOption() {
        setOptions((currentOptions) => [
            ...currentOptions,
            {
                key: "",
                value: "",
            },
        ]);
    }

    function updateOption(
        index: number,
        field: "key" | "value",
        value: string,
    ) {
        setOptions((currentOptions) =>
            currentOptions.map((option, optionIndex) =>
                optionIndex === index
                    ? {
                          ...option,
                          [field]: value,
                      }
                    : option,
            ),
        );
    }

    function removeOption(index: number) {
        setOptions((currentOptions) =>
            currentOptions.filter(
                (_, optionIndex) => optionIndex !== index,
            ),
        );
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        setError("");

        if (!name.trim()) {
            setError("اسم الوجبة مطلوب.");
            return;
        }

        if (!price.trim()) {
            setError("سعر الوجبة مطلوب.");
            return;
        }

        const parsedPrice = Number(price);

        if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
            setError("يجب أن يكون السعر رقمًا صحيحًا.");
            return;
        }

        if (!categoryId) {
            setError("يرجى اختيار فئة للوجبة.");
            return;
        }

        const validOptions = options.filter(
            (option) =>
                option.key.trim() !== "" &&
                option.value.trim() !== "",
        );

        setIsSubmitting(true);

        try {
            let imageUrl: string | null = null;

            if (image) {
                const upload = await uploadMealImageAction(image);

                if (!upload.success) {
                    setError(upload.message);
                    return;
                }

                imageUrl = upload.data;
            }

            const formattedOptions =
                validOptions.length > 0
                    ? validOptions.map((option) => ({
                          name: option.key.trim(),
                          price: option.value.trim(),
                      }))
                    : null;

            const result = await createMealAction({
                name: name.trim(),
                price: parsedPrice,
                description: description.trim() ,
                imageUrl: imageUrl,
                categoryId: categoryId,
                options: formattedOptions,
            });

            if (!result.success) {
                setError(result.message);
                return;
            }

            router.push("/dashboard/meals");
            router.refresh();
        } catch (error) {
            console.error("Failed to create meal:", error);

            setError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="min-h-screen pb-28" dir="rtl">
            <div className="mx-auto w-full max-w-[1192px] px-4 py-6 sm:px-6 lg:px-8">
                <header className="mb-8">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="mb-5 flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                    >
                        <ArrowRight size={18} />
                        العودة إلى الوجبات
                    </button>

                    <h1 className="text-2xl font-semibold">
                        إضافة وجبة جديدة
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        أضف وجبة جديدة إلى قائمة مطعمك.
                    </p>
                </header>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                >
                    {/* Image */}
                    <section className="rounded-2xl border bg-card p-5">
                        <div className="mb-4">
                            <h2 className="font-semibold">صورة الوجبة</h2>

                            <p className="mt-1 text-sm text-muted-foreground">
                                اختيارية
                            </p>
                        </div>

                        {imagePreview ? (
                            <div className="relative overflow-hidden rounded-xl border">
                                <img
                                    src={imagePreview}
                                    alt="معاينة الوجبة"
                                    className="h-64 w-full object-cover"
                                />

                                <button
                                    type="button"
                                    onClick={removeImage}
                                    className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-background/90 "
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        ) : isProcessingImage ? (
                            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed">
                                <Loader2
                                    size={36}
                                    className="mb-3 animate-spin text-primary"
                                />

                                <span className="font-semibold">
                                    جاري تجهيز الصورة...
                                </span>
                            </div>
                        ) : (
                            <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed transition hover:border-primary hover:bg-primary/5">
                                <ImagePlus
                                    size={36}
                                    className="mb-3 text-primary"
                                />

                                <span className="font-semibold">
                                    اختر صورة للوجبة
                                </span>

                                <span className="mt-1 text-sm text-muted-foreground">
                                    اضغط لاختيار صورة من جهازك
                                </span>

                                <input
                                    type="file"
                                    accept={IMAGE_INPUT_ACCEPT}
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                            </label>
                        )}

                        {imageError && (
                            <p className="mt-3 text-sm text-destructive">
                                {imageError}
                            </p>
                        )}
                    </section>

                    {/* Basic information */}
                    <section className="rounded-2xl border bg-card p-5">
                        <div className="mb-5">
                            <h2 className="font-semibold">
                                معلومات الوجبة
                            </h2>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    اسم الوجبة
                                </label>

                                <input
                                    type="text"
                                    value={name}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                    placeholder="مثال: برغر كلاسيكي"
                                    className="h-12 w-full rounded-xl border bg-background px-4 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    السعر
                                </label>

                                <div className="relative">
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        inputMode="numeric"
                                        value={price}
                                        onChange={(event) =>
                                            setPrice(event.target.value)
                                        }
                                        placeholder="0"
                                        className="h-12 w-full rounded-xl border bg-background px-4 pl-16 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                                        dir="ltr"
                                    />

                                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                        د.ع
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-lg font-semibold">
                                    الوصف <span className="text-xs text-black font-semibold">اختياري</span>
                                </label>

                                <textarea
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(event.target.value)
                                    }
                                    placeholder="اكتب وصفًا للوجبة..."
                                    rows={5}
                                    className="w-full resize-none rounded-xl border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    الفئة
                                </label>

                                <select
                                    value={categoryId}
                                    onChange={(event) =>
                                        setCategoryId(event.target.value)
                                    }
                                    disabled={isLoadingCategories}
                                    className="h-12 w-full rounded-xl border bg-background px-4 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <option value="">
                                        {isLoadingCategories
                                            ? "جاري تحميل الفئات..."
                                            : "اختر فئة"}
                                    </option>

                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </section>

                    {/* Options */}
                    <section className="rounded-2xl border bg-card p-5">
                        <div className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <h2 className="font-semibold">
                                    خيارات الوجبة <span className="text-xs text-muted-foreground font-normal">(اختياري)</span>
                                </h2>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    مثل الحجم أو نوع الإضافة. السعر الإضافي يُضاف إلى سعر الوجبة، واكتب 0 إذا كان الخيار مجانياً.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={addOption}
                                className="flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                            >
                                <Plus size={17} />
                                إضافة
                            </button>
                        </div>

                        <div className="space-y-3">
                            {options.map((option, index) => (
                                <div
                                    key={index}
                                    className="flex gap-2"
                                >
                                    <input
                                        type="text"
                                        value={option.key}
                                        onChange={(event) =>
                                            updateOption(
                                                index,
                                                "key",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="اسم الخيار (مثال: حجم كبير)"
                                        aria-label={`اسم الخيار ${index + 1}`}
                                        className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-3 outline-none focus:border-primary"
                                    />

                                    <div className="relative w-36 shrink-0">
                                    <input
                                        type="number"
                                        min="0"
                                        step="250"
                                        inputMode="numeric"
                                        dir="ltr"
                                        value={option.value}
                                        onChange={(event) =>
                                            updateOption(
                                                index,
                                                "value",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="السعر الإضافي"
                                        aria-label={`السعر الإضافي للخيار ${index + 1} بالدينار`}
                                        className="h-11 w-full rounded-xl border bg-background pl-10 pr-3 outline-none focus:border-primary"
                                    />
                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                        د.ع
                                    </span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeOption(index)
                                        }
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-destructive transition hover:bg-destructive/10"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Error */}
                    {error && (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                            {error}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={isSubmitting || isProcessingImage}
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-6 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2
                                    size={20}
                                    className="animate-spin"
                                />
                                جاري الحفظ...
                            </>
                        ) : (
                            <>
                                <Utensils size={20} />
                                إنشاء الوجبة
                            </>
                        )}
                    </button>
                </form>
            </div>
        </main>
    );
}