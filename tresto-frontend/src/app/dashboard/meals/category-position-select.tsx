"use client";

import type Category from "@/models/category-model";

/**
 * Moves `id` to `position` (1 = first) in a list of category ids and returns the new list.
 */
export function moveCategory(ids: string[], id: string, position: number): string[] {
    const rest = ids.filter((item) => item !== id);
    const index = Math.min(Math.max(position - 1, 0), rest.length);
    return [...rest.slice(0, index), id, ...rest.slice(index)];
}

type CategoryPositionSelectProps = {
    id: string;
    /** The restaurant's categories in their current order. */
    categories: Category[];
    /** The category being edited; omit when adding a new one. */
    editing?: Category;
    /** Chosen position, 1 = first. */
    value: number;
    onChange: (position: number) => void;
};

/**
 * Drop-down of the positions that exist, each named after where the category would land,
 * so the admin can never pick a position outside the list.
 */
export default function CategoryPositionSelect({ id, categories, editing, value, onChange }: CategoryPositionSelectProps) {
    const options = editing
        ? categories.map((category, index) => ({
            position: index + 1,
            label: category.id === editing.id
                ? `${index + 1} — الموضع الحالي`
                : `${index + 1} — مكان «${category.name}»`,
        }))
        : [
            ...categories.map((category, index) => ({
                position: index + 1,
                label: `${index + 1} — قبل «${category.name}»`,
            })),
            { position: categories.length + 1, label: `${categories.length + 1} — في النهاية (افتراضي)` },
        ];

    const selected = Math.min(Math.max(value, 1), options.length);

    return (
        <div>
            <label htmlFor={id} className="mb-2 block text-sm font-semibold">ترتيب الفئة في القائمة</label>
            <select
                id={id}
                value={selected}
                onChange={(event) => onChange(Number(event.target.value))}
                className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] outline-none focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
            >
                {options.map((option) => (
                    <option key={option.position} value={option.position}>
                        {option.label}
                    </option>
                ))}
            </select>
            <p className="mt-1.5 text-[13px] text-ui-muted">
                رقم 1 هو أول فئة تظهر للزبائن في قائمة الطعام.
            </p>
        </div>
    );
}
