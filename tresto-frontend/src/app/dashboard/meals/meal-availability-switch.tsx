"use client";

import StatusSwitch from "@/components/ui/status-switch";

type MealAvailabilitySwitchProps = {
    mealName: string;
    isAvailable: boolean;
    /** While the change is being saved: the switch shows the new state but can't be toggled again. */
    isSaving: boolean;
    onChange: (isAvailable: boolean) => void;
    className?: string;
};

/**
 * The meal card's availability switch ("متوفر" / "غير متوفر"), in place of the old status badge.
 */
export default function MealAvailabilitySwitch({
    mealName,
    isAvailable,
    isSaving,
    onChange,
    className,
}: MealAvailabilitySwitchProps) {
    return (
        <StatusSwitch
            checked={isAvailable}
            isSaving={isSaving}
            onChange={onChange}
            ariaLabel={`إتاحة ${mealName} للطلب`}
            onLabel="متوفر"
            offLabel="غير متوفر"
            className={className}
        />
    );
}
