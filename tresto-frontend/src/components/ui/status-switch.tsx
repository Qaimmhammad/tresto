"use client";

import { Switch } from "@base-ui/react/switch";

type StatusSwitchProps = {
    checked: boolean;
    /** While a change is being saved: shows the new state but can't be toggled again. */
    isSaving?: boolean;
    onChange: (checked: boolean) => void;
    /** Screen-reader name, e.g. "إتاحة برغر للطلب". */
    ariaLabel: string;
    onLabel: string;
    offLabel: string;
    className?: string;
};

/**
 * Compact on/off switch with its current state written next to it (green when on, grey when off).
 */
export default function StatusSwitch({
    checked,
    isSaving = false,
    onChange,
    ariaLabel,
    onLabel,
    offLabel,
    className = "",
}: StatusSwitchProps) {
    return (
        <div className={`flex items-center gap-2 ${className}`}>
            <Switch.Root
                checked={checked}
                onCheckedChange={(value) => onChange(value)}
                disabled={isSaving}
                aria-label={ariaLabel}
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-gray-300 p-0.5 shadow-inner transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:ring-offset-2 data-checked:bg-emerald-500 data-disabled:cursor-wait data-disabled:opacity-70"
            >
                <Switch.Thumb className="block h-5 w-5 rounded-full bg-white shadow-md ring-1 ring-black/5 transition-transform duration-200 ease-out data-checked:translate-x-5 rtl:data-checked:-translate-x-5" />
            </Switch.Root>

            <span
                aria-hidden="true"
                className={`text-xs font-semibold transition-colors ${checked ? "text-emerald-700" : "text-muted-foreground"}`}
            >
                {checked ? onLabel : offLabel}
            </span>
        </div>
    );
}
