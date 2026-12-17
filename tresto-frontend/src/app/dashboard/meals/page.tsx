"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteMealAction, getMealsAction, updateMealAvailabilityAction } from "./actions";
import MealAvailabilitySwitch from "./meal-availability-switch";
import { LoaderCircle } from "lucide-react";
import { AdminPage, AdminPageHeader } from "@/components/admin/admin-page";
import EmptyStateCard from "@/components/admin/empty-state-card";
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
import {
    createCategoryAction,
    deleteCategoryAction,
    getCategoriesAction,
    isRestaurantAdminAction,
    reorderCategoriesAction,
    updateCategoryNameAction,
} from "./categories-actions";
import CategoryPositionSelect, { moveCategory } from "./category-position-select";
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
    // Position (1 = first) chosen for the new category; null = last, the default.
    const [newCategoryPosition, setNewCategoryPosition] = useState<number | null>(null);
    // Only the restaurant's admin may choose where a category appears.
    const [isRestaurantAdmin, setIsRestaurantAdmin] = useState(false);
    const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
    const [editCategoryName, setEditCategoryName] = useState("");
    const [editCategoryPosition, setEditCategoryPosition] = useState(1);
    const [isSavingCategory, setIsSavingCategory] = useState(false);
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
        isRestaurantAdminAction()
            .then(setIsRestaurantAdmin)
            .catch(() => setIsRestaurantAdmin(false));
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

            let updatedCategories = await getCategoriesAction();

            // The backend puts a new category last; move it if the admin chose another position.
            const lastPosition = updatedCategories.length;
            if (isRestaurantAdmin && newCategoryPosition !== null && newCategoryPosition < lastPosition) {
                const order = moveCategory(
                    updatedCategories.map((category) => category.id),
                    result.data.id,
                    newCategoryPosition,
                );
                const reordered = await reorderCategoriesAction(order);

                if (!reordered.success) {
                    setCategories(updatedCategories);
                    setDialogError(`أُنشئت الفئة في آخر القائمة، لكن تعذر نقلها إلى الموضع المختار: ${reordered.message}`);
                    return;
                }

                updatedCategories = reordered.data;
            }

            setCategories(updatedCategories);

            setCategoryName("");
            setNewCategoryPosition(null);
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

    function openEditCategory(category: Category) {
        setDialogError(null);
        setEditCategoryName(category.name);
        setEditCategoryPosition(categories.findIndex((item) => item.id === category.id) + 1);
        setCategoryToEdit(category);
    }

    async function handleSaveCategory(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!categoryToEdit) return;

        const name = editCategoryName.trim();
        if (name.length < 3) {
            setDialogError("اسم الفئة يجب أن يكون بين 3 و 20 حرفاً.");
            return;
        }

        setIsSavingCategory(true);
        setDialogError(null);

        try {
            let updatedCategories = categories;

            if (name !== categoryToEdit.name) {
                const renamed = await updateCategoryNameAction(categoryToEdit.id, name);
                if (!renamed.success) {
                    setDialogError(renamed.message);
                    return;
                }
                updatedCategories = updatedCategories.map((category) =>
                    category.id === categoryToEdit.id ? { ...category, name } : category
                );
            }

            const currentPosition = updatedCategories.findIndex((category) => category.id === categoryToEdit.id) + 1;
            if (editCategoryPosition !== currentPosition) {
                const reordered = await reorderCategoriesAction(
                    moveCategory(updatedCategories.map((category) => category.id), categoryToEdit.id, editCategoryPosition)
                );
                if (!reordered.success) {
                    setCategories(updatedCategories);
                    setDialogError(reordered.message);
                    return;
                }
                updatedCategories = reordered.data;
            }

            setCategories(updatedCategories);
            setCategoryToEdit(null);
        } catch (error) {
            console.error("Failed to save category:", error);
            setDialogError(CONNECTION_ERROR_MESSAGE);
        } finally {
            setIsSavingCategory(false);
        }
    }

    return (
        <>
            <AdminPage>
                <AdminPageHeader
                    title="الوجبات"
                    description="أدر أطباق قائمة الطعام وفئاتها وتوفرها."
                    actions={
                        <>
                            <button
                                type="button"
                                onClick={() => guard(() => { setDialogError(null); setNewCategoryPosition(null); setIsCategoryDialogOpen(true); })}
                                className="inline-flex h-[46px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-5 text-[15px] font-semibold text-ui-ink hover:border-ui-accent"
                            >
                                <Plus size={18} strokeWidth={1.7} />
                                إضافة فئة
                            </button>
                            <button
                                type="button"
                                onClick={handleAddMeal}
                                className="inline-flex h-[46px] items-center gap-2 rounded-[10px] bg-ui-accent px-5 text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
                            >
                                <Plus size={18} strokeWidth={1.7} />
                                إضافة وجبة
                            </button>
                        </>
                    }
                />

                {categoriesError && (
                    <p role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm font-semibold text-ui-accent">
                        {categoriesError}
                    </p>
                )}

                <div className="relative">
                    <label htmlFor="meal-search" className="sr-only">البحث عن وجبة</label>
                    <Search
                        size={20}
                        strokeWidth={1.7}
                        className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-ui-muted"
                    />
                    <input
                        id="meal-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="البحث عن وجبة..."
                        className="h-[62px] w-full rounded-[14px] border border-ui-line bg-white pl-5 pr-14 text-[15px] outline-none transition placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                    />
                </div>

                {/* Category tabs: red active text with a 3 px underline. */}
                <nav aria-label="الفئات" className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-ui-line">
                    <button
                        type="button"
                        onClick={() => setSelectedCategoryId(null)}
                        aria-pressed={selectedCategoryId === null}
                        className={`-mb-px h-11 shrink-0 border-b-[3px] text-[15px] ${selectedCategoryId === null
                            ? "border-ui-accent font-semibold text-ui-accent"
                            : "border-transparent text-ui-muted hover:text-ui-ink"
                            }`}
                    >
                        الكل
                    </button>

                    {isLoadingCategories ? (
                        <span className="self-center text-sm text-ui-muted">جاري التحميل...</span>
                    ) : (
                        categories.map((category) => {
                            const active = selectedCategoryId === category.id;
                            return (
                                <div
                                    key={category.id}
                                    className={`-mb-px flex h-11 shrink-0 items-center gap-1 border-b-[3px] ${active ? "border-ui-accent" : "border-transparent"}`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategoryId(category.id)}
                                        aria-pressed={active}
                                        className={`h-full text-[15px] ${active ? "font-semibold text-ui-accent" : "text-ui-muted hover:text-ui-ink"}`}
                                    >
                                        {category.name}
                                    </button>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger aria-label={`خيارات فئة ${category.name}`}>
                                            <span className="flex size-7 items-center justify-center rounded-[8px] text-ui-muted hover:bg-white hover:text-ui-ink">
                                                <MoreVertical size={16} strokeWidth={1.7} />
                                            </span>
                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent align="end">
                                            {isRestaurantAdmin && (
                                                <DropdownMenuItem onClick={() => guard(() => openEditCategory(category))}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    تعديل الفئة وترتيبها
                                                </DropdownMenuItem>
                                            )}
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
                            );
                        })
                    )}
                </nav>

                <section aria-label="قائمة الوجبات">
                    <div className="mb-4 flex items-center justify-end gap-2">
                        {mealsUsage && (
                            <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-pending-bg px-3 text-xs font-semibold text-ui-accent" dir="rtl">
                                {mealsUsage}
                            </span>
                        )}
                        {filteredMeals && (
                            <span className="text-sm text-ui-muted">
                                {filteredMeals.length.toLocaleString("en-US")} وجبات
                            </span>
                        )}
                    </div>

                    {mealsError ? (
                        <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-ui-context-bg px-6 text-center">
                            <p className="text-sm font-semibold text-ui-accent">تعذر تحميل الوجبات.</p>
                            <Button type="button" variant="outline" onClick={retryLoadingMeals}>
                                إعادة المحاولة
                            </Button>
                        </div>
                    ) : !filteredMeals ? (
                        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="جاري تحميل الوجبات">
                            {[0, 1, 2].map((placeholder) => (
                                <div key={placeholder} className="animate-pulse rounded-2xl border border-ui-line bg-white p-3">
                                    <div className="aspect-[321/166] rounded-xl bg-ui-admin-bg" />
                                    <div className="mt-4 h-4 w-1/2 rounded bg-ui-admin-bg" />
                                    <div className="mt-2 h-3 w-3/4 rounded bg-ui-admin-bg" />
                                </div>
                            ))}
                        </div>
                    ) : filteredMeals.length === 0 ? (
                        search.trim() || selectedCategoryId !== null ? (
                            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-ui-line bg-white px-6 text-center">
                                <Utensils size={36} strokeWidth={1.7} className="mb-3 text-ui-muted" />
                                <h3 className="text-lg font-semibold">لم يتم العثور على وجبات</h3>
                                <p className="mt-1 text-sm text-ui-muted">غيّر البحث أو اختر فئة أخرى.</p>
                            </div>
                        ) : (
                            <EmptyStateCard
                                title="لا توجد وجبات بعد"
                                description="أضف أول وجبة لتظهر مباشرة في قائمة الطعام لدى زبائنك."
                                actionLabel="إضافة وجبة"
                                onAction={handleAddMeal}
                            />
                        )
                    ) : (
                        <div className="space-y-4">
                            {availabilityError && (
                                <p role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm font-semibold text-ui-accent">
                                    {availabilityError}
                                </p>
                            )}

                            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                                {filteredMeals?.map((meal) => (
                                    // The whole card opens the editor (stretched link on the name); the switch and
                                    // action buttons sit above that link so they still work on their own.
                                    <article
                                        key={meal.id}
                                        className="group relative flex flex-col rounded-2xl border border-ui-line bg-white p-3 transition-colors hover:border-ui-accent/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ui-accent/30"
                                    >
                                        <div className="flex aspect-[321/166] items-center justify-center overflow-hidden rounded-xl bg-ui-admin-bg">
                                            {meal.imageUrl ? (
                                                <img
                                                    src={meal.imageUrl}
                                                    alt={meal.name}
                                                    className="size-full object-cover object-center"
                                                />
                                            ) : (
                                                <Utensils size={32} strokeWidth={1.7} className="text-ui-muted" />
                                            )}
                                        </div>

                                        <div className="flex flex-1 flex-col px-1 pb-1 pt-3">
                                            <h3 className="text-xl font-semibold leading-snug">
                                                <Link
                                                    href={`/dashboard/meals/${meal.id}`}
                                                    onClick={(event) => {
                                                        if (!canManage) {
                                                            event.preventDefault();
                                                            guard(() => {});
                                                        }
                                                    }}
                                                    className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-ui-accent"
                                                >
                                                    {meal.name}
                                                </Link>
                                            </h3>
                                            {meal.description && (
                                                <p className="mt-1 line-clamp-2 text-[13px] text-ui-muted">{meal.description}</p>
                                            )}

                                            <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                                                <span className="text-lg font-semibold text-ui-ink">
                                                    {meal.price.toLocaleString("en-US")} د.ع
                                                </span>
                                                <div className="relative z-10 flex items-center gap-1.5">
                                                    <MealAvailabilitySwitch
                                                        mealName={meal.name}
                                                        isAvailable={meal.isAvailable}
                                                        isSaving={savingAvailabilityIds.includes(meal.id)}
                                                        onChange={(isAvailable) =>
                                                            guard(() => handleAvailabilityChange(meal, isAvailable))
                                                        }
                                                    />
                                                    <Link
                                                        href={`/dashboard/meals/${meal.id}`}
                                                        onClick={(event) => {
                                                            if (!canManage) {
                                                                event.preventDefault();
                                                                guard(() => {});
                                                            }
                                                        }}
                                                        aria-label={`تعديل ${meal.name}`}
                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line text-ui-ink outline-none transition hover:border-ui-accent/40 hover:text-ui-accent focus-visible:ring-2 focus-visible:ring-ui-accent/30"
                                                    >
                                                        <Pencil size={16} strokeWidth={1.7} aria-hidden="true" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => guard(() => handleDeleteMeal(meal.id))}
                                                        aria-label={`حذف ${meal.name}`}
                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line text-ui-ink outline-none transition hover:border-ui-accent/40 hover:bg-ui-context-bg hover:text-ui-accent focus-visible:ring-2 focus-visible:ring-ui-accent/30"
                                                    >
                                                        <Trash2 size={16} strokeWidth={1.7} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                <Dialog
                    open={isCategoryDialogOpen}
                    onOpenChange={setIsCategoryDialogOpen}
                >
                    <DialogContent>
                        <DialogHeader dir="rtl">
                            <DialogTitle>إضافة فئة جديدة</DialogTitle>
                            <DialogDescription>
                                أنشئ فئة جديدة لوجبات مطعمك.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleCreateCategory} className="space-y-4" dir="rtl">
                            <label htmlFor="category-name" className="mb-2 block text-sm font-semibold">اسم الفئة</label>
                            <input
                                id="category-name"
                                type="text"
                                value={categoryName}
                                onChange={(event) => setCategoryName(event.target.value)}
                                placeholder="اسم الفئة"
                                className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] outline-none focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                                autoFocus
                                maxLength={20}
                            />

                            {isRestaurantAdmin && !isLoadingCategories && (
                                <CategoryPositionSelect
                                    id="new-category-position"
                                    categories={categories}
                                    value={newCategoryPosition ?? categories.length + 1}
                                    onChange={setNewCategoryPosition}
                                />
                            )}

                            {dialogError && (
                                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-semibold text-destructive">
                                    {dialogError}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isAddingCategory}
                                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white disabled:opacity-60"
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
            </AdminPage>

            <Dialog
                open={!!categoryToEdit}
                onOpenChange={(open) => {
                    if (!open && !isSavingCategory) setCategoryToEdit(null);
                }}
            >
                <DialogContent>
                    <DialogHeader dir="rtl">
                        <DialogTitle>تعديل الفئة</DialogTitle>
                        <DialogDescription>
                            غيّر اسم الفئة أو موضعها في قائمة الطعام.
                        </DialogDescription>
                    </DialogHeader>

                    {categoryToEdit && (
                        <form onSubmit={handleSaveCategory} className="space-y-4" dir="rtl">
                            <div>
                                <label htmlFor="edit-category-name" className="mb-2 block text-sm font-semibold">اسم الفئة</label>
                                <input
                                    id="edit-category-name"
                                    type="text"
                                    value={editCategoryName}
                                    onChange={(event) => setEditCategoryName(event.target.value)}
                                    className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] outline-none focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                                    maxLength={20}
                                />
                            </div>

                            <CategoryPositionSelect
                                id="edit-category-position"
                                categories={categories}
                                editing={categoryToEdit}
                                value={editCategoryPosition}
                                onChange={setEditCategoryPosition}
                            />

                            {dialogError && (
                                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-semibold text-destructive">
                                    {dialogError}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isSavingCategory}
                                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white disabled:opacity-60"
                            >
                                {isSavingCategory ? (
                                    <>
                                        <LoaderCircle className="h-5 w-5 animate-spin" />
                                        جاري الحفظ...
                                    </>
                                ) : (
                                    "حفظ التغييرات"
                                )}
                            </button>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* ================= Dialog الحذف ================= */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-100" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>هل تريد حذف هذه الوجبة؟</DialogTitle>
                    </DialogHeader>

                    <p className="my-2 text-[15px] leading-7 text-ui-muted">
                        ستختفي الوجبة من قائمة الطعام لدى الزبائن ولن يمكن طلبها. لا يمكن التراجع عن هذا الإجراء.
                    </p>

                    {dialogError && (
                        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-semibold text-destructive">
                            {dialogError}
                        </p>
                    )}

                    <DialogFooter className="mt-4">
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
                            {isDeletingMeal ? "جاري الحذف..." : "حذف الوجبة"}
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
                        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-semibold text-destructive" dir="rtl">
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