"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type RegistrationFieldProps = {
    label: string;
    name: string;
    type?: "text" | "password" | "select" | "tel" | "email";
    /** Shown under the field; `important` styles it as a notice. */
    hint?: string;
    hintTone?: "muted" | "important";
    autoComplete?: string;
    options?: { value: string; label: string }[];
    defaultValue?: string;
    placeholder?: string;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
};

export default function RegistrationField({
    label,
    name,
    type = "text",
    placeholder,
    required,
    minLength,
    maxLength,
    options = [],
    defaultValue,
    hint,
    hintTone = "muted",
    autoComplete,
}: RegistrationFieldProps) {
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";
    // Phone numbers, emails and passwords are typed left to right.
    const isLtr = type === "tel" || type === "email";
    const hintId = hint ? `${name}-hint` : undefined;

    const inputType =
        isPassword && showPassword
            ? "text"
            : type;

    if (type === "select") {
        return (
            <div>
                <label
                    htmlFor={name}
                    className="mb-2 block text-sm font-semibold text-ui-ink"
                >
                    {label}
                </label>

                <select
                    id={name}
                    name={name}
                    required={required}
                    defaultValue={defaultValue}
                    className="h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none transition focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                >
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
        );
    }

    return (
        <div>
            <label
                htmlFor={name}
                className="mb-2 block text-sm font-semibold text-ui-ink"
            >
                {label}
            </label>

            <div className="relative">
                <input
                    id={name}
                    name={name}
                    type={inputType}
                    placeholder={placeholder}
                    required={required}
                    minLength={minLength}
                    maxLength={maxLength}
                    defaultValue={defaultValue}
                    autoComplete={autoComplete}
                    dir={isLtr ? "ltr" : undefined}
                    inputMode={type === "tel" ? "tel" : undefined}
                    aria-describedby={hintId}
                    className={`h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none transition placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15 ${
                        isPassword ? "pl-12 text-left" : isLtr ? "text-left" : ""
                    }`}
                    style={
                        isPassword
                            ? { direction: "rtl" }
                            : undefined
                    }
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() =>
                            setShowPassword(!showPassword)
                        }
                        className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-[10px] text-ui-muted transition-colors hover:text-ui-ink"
                        aria-label={
                            showPassword
                                ? "إخفاء كلمة المرور"
                                : "إظهار كلمة المرور"
                        }
                    >
                        {showPassword ? (
                            <EyeOff size={20} strokeWidth={1.7} />
                        ) : (
                            <Eye size={20} strokeWidth={1.7} />
                        )}
                    </button>
                )}
            </div>

            {hint && (
                <p
                    id={hintId}
                    className={`mt-2 text-sm leading-relaxed ${
                        hintTone === "important"
                            ? "rounded-[10px] border border-[#f0d9a8] bg-ui-upload-bg px-3 py-2 text-ui-ink"
                            : "text-ui-muted"
                    }`}
                >
                    {hint}
                </p>
            )}
        </div>
    );
}