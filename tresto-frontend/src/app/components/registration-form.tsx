"use client";

import RegistrationField from "./registration-fields";
import RouteButton from "./route-button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRestaurantRegistrationStore } from "../stores/restaurant-registration-store";
import { DEFAULT_BUSINESS_TYPE, isBusinessType } from "@/models/business-type";
import { isValidIraqiPhoneNumber, normalizeIraqiPhoneNumber } from "@/helpers/phone-number";

export type RegistrationFieldData = {
  label: string;
  name: string;
  type?: "text" | "password" | "select" | "tel" | "email";
  hint?: string;
  hintTone?: "muted" | "important";
  autoComplete?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
};

type RegistrationFormProps = {
  fields: RegistrationFieldData[];
  /** Optional: when omitted, the page frame (AuthLayout) supplies the heading. */
  formTitle?: string;
  formDescription?: string;
  route: string;
  storageKey: string;
};



export default function RegistrationForm({
  fields,
  formTitle,
  formDescription,
  route,
  storageKey
}: RegistrationFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");

  const updateRestaurant =
    useRestaurantRegistrationStore(
      (state) => state.updateRestaurant
    );

  const updateAdmin =
    useRestaurantRegistrationStore(
      (state) => state.updateAdmin
    );

  // Coming back from step 2 keeps what was typed (the answers are only kept in memory).
  const [saved] = useState(() => {
    const { restaurant, admin } = useRestaurantRegistrationStore.getState().data;
    const values: Record<string, string | undefined> = {
      restaurantName: restaurant?.name,
      businessType: restaurant?.businessType,
      name: admin?.name,
      username: admin?.userName,
      phone: admin?.phone,
      email: admin?.email ?? undefined,
      password: admin?.password,
      confirmPassword: admin?.password,
    };
    return values;
  });

  // onSubmit, not a form action: a form action clears every field afterwards, which would
  // wipe what the user typed whenever a validation error is shown.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());

    const restaurantName = String(data.restaurantName ?? "").trim();
    const password = String(data.password ?? "");

    if (restaurantName.length < 3 || restaurantName.length > 50) {
      setError("اسم المطعم يجب أن يكون بين 3 و 50 حرفاً.");
      return;
    }

    const phone = String(data.phone ?? "").trim();
    const email = String(data.email ?? "").trim();

    if ("phone" in data && !isValidIraqiPhoneNumber(phone)) {
      setError("رقم الهاتف غير صحيح. اكتبه بالشكل 07701234567.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("البريد الإلكتروني غير صحيح. اتركه فارغاً أو اكتبه بالشكل name@example.com.");
      return;
    }

    if (password.length < 6) {
      setError("كلمة المرور يجب ألا تقل عن 6 أحرف.");
      return;
    }

    if ("confirmPassword" in data && data.confirmPassword !== password) {
      setError("كلمة المرور وتأكيدها غير متطابقين.");
      return;
    }

    setError("");

    const admin = {
      name: data.name as string,
      password,
      userName: data.username as string,
      phone: normalizeIraqiPhoneNumber(phone),
      email: email || null,
    };

    updateRestaurant({
      name: restaurantName,
      businessType: isBusinessType(data.businessType)
        ? data.businessType
        : DEFAULT_BUSINESS_TYPE,
    });

    updateAdmin(admin);

    router.push(route);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      {formTitle && <h2 className="text-2xl font-semibold text-ui-ink">{formTitle}</h2>}
      {formDescription && <p className="mb-8 mt-1 text-ui-muted">{formDescription}</p>}

      <div className="space-y-[22px]">
        {fields.map((field) => (
          <RegistrationField
            key={field.name}
            label={field.label}
            name={field.name}
            type={field.type}
            placeholder={field.placeholder}
            required={field.required}
            maxLength={field.maxLength}
            minLength={field.minLength}
            options={field.options}
            defaultValue={saved[field.name] ?? field.defaultValue}
            hint={field.hint}
            hintTone={field.hintTone}
            autoComplete={field.autoComplete}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm text-ui-accent">
          {error}
        </p>
      )}

      <RouteButton
        title="متابعة"
        fontSize={15}
        fontWeight="semibold"
        type="submit"
      />
    </form>
  );
}
