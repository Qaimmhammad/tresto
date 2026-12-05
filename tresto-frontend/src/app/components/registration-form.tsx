"use client";

import RegistrationField from "./registration-fields";
import RouteButton from "./route-button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRestaurantRegistrationStore } from "../stores/restaurant-registration-store";
import { DEFAULT_BUSINESS_TYPE, isBusinessType } from "@/models/business-type";

export type RegistrationFieldData = {
  label: string;
  name: string;
  type?: "text" | "password" | "select";
  options?: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
};

type RegistrationFormProps = {
  fields: RegistrationFieldData[];
  formTitle: string;
  formDescription: string;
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
    <form onSubmit={handleSubmit}>
      <div className="bg-white rounded-3xl py-6 px-4 md:px-6 w-full max-w-lg shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100">

        <span className="text-2xl font-bold text-black block">
          {formTitle}
        </span>

        <span className="text-gray-700 block pb-8">
          {formDescription}
        </span>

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
            defaultValue={field.defaultValue}
          />
        ))}

        {error && (
          <p role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <RouteButton
          title="متابعة"
          fontSize={20}
          fontWeight="normal"
          type="submit"
        />
      </div>
    </form>
  );
}
