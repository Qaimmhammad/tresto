"use server";

import restaurantRegistration, {
  RestaurantRegistration,
} from "@/api/restaurant/restaurant-registration";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

export default async function registerRestaurant(
  data: RestaurantRegistration
): Promise<ActionResult<{ slug: string }>> {
  return runAction(
    async () => ({ slug: (await restaurantRegistration(data)).restaurant.slug }),
    {
      fields: {
        "restaurant.name": "اسم المطعم (3 إلى 50 حرفاً)",
        "restaurant.business_type": "نوع النشاط",
        "admin.name": "الإسم",
        "admin.user_name": "اسم المستخدم",
        "admin.password": "كلمة المرور (6 أحرف على الأقل)",
        "settings.logo_url": "شعار المطعم",
        "settings.title": "العنوان الرئيسي",
        "settings.subtitle": "العنوان الفرعي",
        "settings.primary_color": "اللون الأساسي",
        "settings.secondary_color": "اللون الثانوي",
      },
    }
  );
}
