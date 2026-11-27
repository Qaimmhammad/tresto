import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/api/auth/user";
import OffersClient from "./offers-client";
import {
  getDiscountsAction,
  getOfferMealsAction,
  getPromoCodesAction,
} from "./actions";

export default async function OffersPage() {
  const currentUser = await getCurrentUser();

  if (currentUser?.user.role !== "admin") {
    redirect("/dashboard");
  }

  const [discountsResult, promoCodesResult, mealsResult] = await Promise.all([
    getDiscountsAction(),
    getPromoCodesAction(),
    getOfferMealsAction(),
  ]);

  const loadError = [discountsResult, promoCodesResult, mealsResult]
    .find((result) => !result.success);

  return (
    <OffersClient
      initialDiscounts={discountsResult.success ? discountsResult.data : []}
      initialPromoCodes={promoCodesResult.success ? promoCodesResult.data : []}
      meals={mealsResult.success ? mealsResult.data : []}
      loadError={loadError && !loadError.success ? loadError.message : null}
    />
  );
}
