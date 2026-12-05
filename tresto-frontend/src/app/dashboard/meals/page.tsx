"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteMealAction, getMealsAction, updateMealAvailabilityAction } from "./actions";
import MealAvailabilitySwitch from "./meal-availability-switch";
import { LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { MoreVertical, Trash2 } from "lucide-react";
import {
    Plus,
    Search,
    Pencil,
    Utensils,
} from "lucide-react";
import type Meal from "@/models/meal-model";
import type Category from "@/models/category-model";
import { createCategoryAction, deleteCategoryAction, getCategoriesAction } from "./categories-actions";
import { CONNECTION_ERROR_MESSAGE } from "@/helpers/action-result";
import { getMeal } from "@/api/meals/meals";
import Link from "next/link";
import { useSubscription } from "../subscription/subscription-provider";



export default function MealsPage() {

    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
    const [isDeletingCategory, setIsDeletingCategory] = useState(false);



    const [deletingMealId, setDeletingMealId] = useState<string | null>(null);
    const router = useRouter();
    const { guard, canManage, usage, usageLabel } = useSubscription();
    // undefined = still loading; the empty state is shown only after a successful load.
    const [meals, setMeals] = useState<Meal[]>();
    const [mealsError, setMealsError] = useState(false);
    const [mealsReload, setMealsReload] = useState(0);
    // Meals whose availability is being saved, and the last save error.
    const [savingAvailabilityIds, setSavingAvailabilityIds] = useState<string[]>([]);
    const [availabilityError, setAvailabilityError] = useState<string | null>(null);

    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);

    const [search, setSearch] = useState("");
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

    const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [categoryName, setCategoryName] = useState("");
    // Error of the open dialog (add category, delete meal, delete category), and of loading categories.
    const [dialogError, setDialogError] = useState<string | null>(null);
    const [categoriesError, setCategoriesError] = useState<string | null>(null);
    const [isDeletingMeal, setIsDeletingMeal] = useState(false);

    useEffect(() => {
        async function fetchCategories() {
            try {
                const data = await getCategoriesAction();
                setCategories(data);
            } catch (error) {
                console.error("Failed to fetch categories:", error);
                setCategoriesError("تعذر تحميل فئات الوجبات. تحقق من اتصالك بالإنترنت ثم حدّث الصفحة.");
            } finally {
                setIsLoadingCategories(false);
            }
        }

        fetchCategories();
    }, []);

    useEffect(() => {
        let isCancelled = false;

        getMealsAction()
            .then((data) => {
                if (!isCancelled) {
                    setMeals(data);
                }
            })
            .catch((error) => {
                console.error("Failed to fetch meals:", error);

                if (!isCancelled) {
                    setMealsError(true);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [mealsReload]);

    function retryLoadingMeals() {
        setMealsError(false);
        setMeals(undefined);
        setMealsReload((count) => count + 1);
    }

    const filteredMeals = useMemo(() => {
        return meals?.filter((meal) => {
            const matchesSearch = meal.name
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesCategory =
                selectedCategoryId === null ||
                meal.categoryId === selectedCategoryId;

            return matchesSearch && matchesCategory;
        });
    }, [meals, search, selectedCategoryId]);

    async function handleCreateCategory(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (categoryName.trim().length < 3) {
            setDialogError("اسم الفئة يجب أن يكون بين 3 و 20 حرفاً.");
            return;
        }

        setIsAddingCategory(true);
        setDialogError(null);

        try {
            const result = await createCategoryAction({ name: categoryName.trim() });

            if (!result.success) {
                setDialogError(result.message);
                return;
            }

            const updatedCategories = await getCategoriesAction();
            setCategories(updatedCategories);

            setCategoryName("");
            setIsCategoryDialogOpen(false);
        } catch (error) {
            console.error("Failed to create category:", error);
            setDialogError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setIsAddingCategory(false);
        }
    }


    /**
     * Flips the switch right away, saves only the availability in the background, and puts it
     * back (with a message) if saving fails.
     */
    async function handleAvailabilityChange(meal: Meal, isAvailable: boolean) {
        const setMealAvailability = (value: boolean) =>
            setMeals((previous) =>
                previous?.map((item) => (item.id === meal.id ? { ...item, isAvailable: value } : item))
            );

        setAvailabilityError(null);
        setSavingAvailabilityIds((ids) => [...ids, meal.id]);
        setMealAvailability(isAvailable);

        try {
            const result = await updateMealAvailabilityAction(meal.id, isAvailable);

            if (!result.success) {
                setMealAvailability(!isAvailable);
                setAvailabilityError(`تعذر تغيير توفر "${meal.name}": ${result.message}`);
            }
        } catch (error) {
            console.error("Failed to update meal availability:", error);
            setMealAvailability(!isAvailable);
            setAvailabilityError(`تعذر تغيير توفر "${meal.name}". ${CONNECTION_ERROR_MESSAGE}`);
        } finally {
            setSavingAvailabilityIds((ids) => ids.filter((id) => id !== meal.id));
        }
    }

    function handleDeleteMeal(mealId: string) {
        setDialogError(null);
        setDeletingMealId(mealId);
        setIsDeleteOpen(true);
    }

    function handleAddMeal() {
        guard(() => router.push("/dashboard/meals/add-meal"), {
            resource: "meals",
            count: meals?.length ?? usage.meals,
        });
    }

    const mealsUsage = usageLabel("meals", meals?.length ?? usage.meals);


    async function onConfirmDelete() {
        if (!deletingMealId) return;

        setIsDeletingMeal(true);
        setDialogError(null);

        try {
            const result = await deleteMealAction(deletingMealId);

            if (!result.success) {
                setDialogError(result.message);
                return;
            }

            setIsDeleteOpen(false);
            setMeals((prevMeals) => prevMeals?.filter((meal) => meal.id != deletingMealId));
        } catch (error) {
            console.error("Failed to delete meal:", error);
            setDialogError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setIsDeletingMeal(false);
        }
    }

    return (
        <>
            <main className="min-h-screen pb-28" dir="rtl">
                <div className="mx-auto w-full max-w-5xl px-4 py-6">
                    <header className="mb-6">
                        <h1 className="text-2xl font-bold">الوجبات</h1>
                    </header>

                    {categoriesError && (
                        <p role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
                            {categoriesError}
                        </p>
                    )}

                    <div className="relative mb-6">
                        <Search
                            size={20}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="البحث عن وجبة..."
                            className="h-12 w-full rounded-xl border bg-background pl-12 pr-4 outline-none transition focus:border-primary"
                        />
                    </div>

                    <section className="mb-8">
                        <h2 className="mb-3 font-semibold">الفئات</h2>


                        <div className="flex gap-3 overflow-x-auto pb-2">
                            <button
                                type="button"
                                onClick={() => guard(() => { setDialogError(null); setIsCategoryDialogOpen(true); })}
                                className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
                            >
                                <Plus size={16} />
                                إضافة فئة
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedCategoryId(null)}
                                className={`h-10 shrink-0 rounded-lg border px-4 text-sm font-medium ${selectedCategoryId === null
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "bg-background"
                                    }`}
                            >
                                الكل
                            </button>

                            {isLoadingCategories ? (
                                <span className="text-sm text-muted-foreground self-center">
                                    جاري التحميل...
                                </span>
                            ) : (
                                categories.map((category) => (
                                    <div
                                        key={category.id}
                                        className="flex h-10 shrink-0 items-center overflow-hidden rounded-lg border"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCategoryId(category.id)}
                                            className={`h-full px-4 text-sm font-medium ${selectedCategoryId === category.id
                                                ? "bg-primary text-primary-foreground"
                                                : "bg-background"
                                                }`}
                                        >
                                            {category.name}
                                        </button>

                                        <DropdownMenu>
                                            <DropdownMenuTrigger>
                                                <span
                                                    className="flex h-full w-9 items-center justify-center border-l hover:bg-muted"
                                                >
                                                    <MoreVertical size={16} />
                                                </span>
                                            </DropdownMenuTrigger>

                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    className="text-destructive focus:text-destructive"
                                                    onClick={() => guard(() => { setDialogError(null); setCategoryToDelete(category); })}
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    حذف الفئة
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                ))
                            )}
                        </div>

                    </section>

                    <section>
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="font-semibold">الوجبات</h2>
                            <div className="flex items-center gap-2">
                                {mealsUsage && (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700" dir="rtl">
                                        {mealsUsage}
                                    </span>
                                )}
                                {filteredMeals && (
                                    <span className="text-sm text-muted-foreground">
                                        {filteredMeals.length} وجبات
                                    </span>
                                )}
                            </div>
                        </div>

                        {mealsError ? (
                            <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 text-center">
                                <p className="text-sm font-semibold text-destructive">
                                    تعذر تحميل الوجبات.
                                </p>
                                <Button type="button" variant="outline" onClick={retryLoadingMeals}>
                                    إعادة المحاولة
                                </Button>
                            </div>
                        ) : !filteredMeals ? (
                            <div className="space-y-3" role="status" aria-label="جاري تحميل الوجبات">
                                {[0, 1, 2].map((placeholder) => (
                                    <div
                                        key={placeholder}
                                        className="flex animate-pulse items-center gap-4 rounded-xl border bg-card p-4"
                                    >
                                        <div className="h-20 w-20 shrink-0 rounded-lg bg-muted" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 w-1/3 rounded bg-muted" />
                                            <div className="h-3 w-2/3 rounded bg-muted" />
                                            <div className="h-3 w-1/4 rounded bg-muted" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : filteredMeals.length === 0 ? (
                            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed">
                                <Utensils
                                    size={40}
                                    className="mb-3 text-muted-foreground"
                                />
                                <h3 className="font-semibold">لم يتم العثور على وجبات</h3>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    أضف وجبة أو قم بتغيير البحث.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {availabilityError && (
                                    <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
                                        {availabilityError}
                                    </p>
                                )}

                                {filteredMeals?.map((meal) => (
                                    // The whole card opens the editor (stretched link on the name); the switch and
                                    // delete button sit above that link so they still work on their own.
                                    <article
                                        key={meal.id}
                                        className="group relative flex items-center gap-4 rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary/30"
                                    >
                                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                                            {meal.imageUrl ? (
                                                <img
                                                    src={meal.imageUrl}
                                                    alt={meal.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <Utensils
                                                    size={28}
                                                    className="text-muted-foreground"
                                                />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold">
                                                        <Link
                                                            href={`/dashboard/meals/${meal.id}`}
                                                            onClick={(event) => {
                                                                if (!canManage) {
                                                                    event.preventDefault();
                                                                    guard(() => {});
                                                                }
                                                            }}
                                                            className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] group-hover:text-primary"
                                                        >
                                                            {meal.name}
                                                        </Link>
                                                    </h3>
                                                    {meal.description && (
                                                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                            {meal.description}
                                                        </p>
                                                    )}
                                                </div>

                                                <span className="shrink-0 font-semibold" dir="ltr">
                                                    {meal.price} IQD
                                                </span>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between">
                                                <MealAvailabilitySwitch
                                                    className="relative z-10"
                                                    mealName={meal.name}
                                                    isAvailable={meal.isAvailable}
                                                    isSaving={savingAvailabilityIds.includes(meal.id)}
                                                    onChange={(isAvailable) =>
                                                        guard(() => handleAvailabilityChange(meal, isAvailable))
                                                    }
                                                />

                                                <div className="relative z-10 flex items-center gap-1">
                                                    <Link
                                                        href={`/dashboard/meals/${meal.id}`}
                                                        onClick={(event) => {
                                                            if (!canManage) {
                                                                event.preventDefault();
                                                                guard(() => {});
                                                            }
                                                        }}
                                                        aria-label={`تعديل ${meal.name}`}
                                                        className="flex h-8 w-8 items-center justify-center rounded-lg border text-foreground/70 transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/30 outline-none"
                                                    >
                                                        <Pencil size={16} aria-hidden="true" />
                                                    </Link>

                                                    <button
                                                        type="button"
                                                        onClick={() => guard(() => handleDeleteMeal(meal.id))}
                                                        aria-label={`حذف ${meal.name}`}
                                                        className="flex h-8 w-8 items-center justify-center rounded-lg border text-foreground/70 transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive/30 outline-none"
                                                    >
                                                        <Trash2 size={16} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 p-4 backdrop-blur">
                    <div className="mx-auto flex w-full max-w-5xl justify-end">
                        <button
                            type="button"
                            onClick={handleAddMeal}
                            className="flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground"
                        >
                            <Plus size={20} />
                            إضافة وجبة
                        </button>
                    </div>
                </div>

                <Dialog
                    open={isCategoryDialogOpen}
                    onOpenChange={setIsCategoryDialogOpen}
                >
                    <DialogContent>
                        <DialogHeader dir="rtl" className="mr-5">
                            <DialogTitle>إضافة فئة جديدة</DialogTitle>
                            <DialogDescription>
                                أنشئ فئة جديدة لوجبات مطعمك.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleCreateCategory} className="space-y-4" dir="rtl">
                            <input
                                type="text"
                                value={categoryName}
                                onChange={(event) => setCategoryName(event.target.value)}
                                placeholder="اسم الفئة"
                                className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus:border-primary text-sm"
                                autoFocus
                                maxLength={20}
                            />

                            {dialogError && (
                                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                                    {dialogError}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isAddingCategory}
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary font-medium text-primary-foreground disabled:opacity-50"
                            >
                                {isAddingCategory ? (
                                    <>
                                        <LoaderCircle className="h-5 w-5 animate-spin" />
                                        جاري الإنشاء...
                                    </>
                                ) : (
                                    "إنشاء فئة"
                                )}
                            </button>
                        </form>
                    </DialogContent>
                </Dialog>
            </main>
            <div className="fixed bottom-14 right-0 border-t bg-background/95 p-4 backdrop-blur">
                <div className="mx-auto flex w-full max-w-5xl justify-end">
                    <button
                        type="button"
                        onClick={handleAddMeal}
                        className="flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground"
                        dir="rtl"
                    >
                        <Plus size={20} />
                        إضافة وجبة
                    </button>
                </div>
            </div>

            {/* ================= Dialog الحذف ================= */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-100" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>تأكيد الحذف</DialogTitle>
                    </DialogHeader>

                    <p className="text-sm text-muted-foreground my-2">
                        هل أنت تأكد من أنك تريد حذف هذه الوجبة؟ لا يمكن التراجع عن هذا الإجراء.
                    </p>

                    {dialogError && (
                        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                            {dialogError}
                        </p>
                    )}

                    <DialogFooter className="mt-4 flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsDeleteOpen(false)}
                        >
                            إلغاء
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={onConfirmDelete}
                            disabled={isDeletingMeal}
                        >
                            {isDeletingMeal ? "جاري الحذف..." : "حذف"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={!!categoryToDelete}
                onOpenChange={(open) => {
                    if (!open && !isDeletingCategory) {
                        setCategoryToDelete(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            هل أنت متأكد من حذف الفئة؟
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            هل تريد حذف الفئة "{categoryToDelete?.name}"؟
                            لا يمكن التراجع عن هذا الإجراء.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    {dialogError && (
                        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive" dir="rtl">
                            {dialogError}
                        </p>
                    )}

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeletingCategory}>
                            إلغاء
                        </AlertDialogCancel>

                        <AlertDialogAction
                            disabled={isDeletingCategory}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={async (e) => {
                                e.preventDefault();

                                if (!categoryToDelete) return;

                                try {
                                    setIsDeletingCategory(true);
                                    setDialogError(null);

                                    const result = await deleteCategoryAction(categoryToDelete.id);

                                    if (!result.success) {
                                        setDialogError(result.message);
                                        return;
                                    }

                                    setCategories(categories.filter((category) => category.id != categoryToDelete.id));
                                    setCategoryToDelete(null);
                                } catch (error) {
                                    console.error("Failed to delete category:", error);
                                    setDialogError(CONNECTION_ERROR_MESSAGE);
                                } finally {
                                    setIsDeletingCategory(false);
                                }
                            }}
                        >
                            {isDeletingCategory ? (
                                <>
                                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                    جاري الحذف...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    حذف الفئة
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

        </>
    );
}