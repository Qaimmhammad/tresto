import serverFetch from "../../../api/server-client"
import User from "@/models/user-model"
import type { BusinessType } from "@/models/business-type"
import type { OrderType, PlanFeatures, PlanUsage, RestaurantAvailability, RestaurantStatus, RestaurantSubscription, SubscriptionType } from "@/models/restaurant-account"

export type CurrentRestaurant = {
  id: string,
  name: string,
  slug: string,
  status: RestaurantStatus,
  subscription_type: SubscriptionType,
  business_type: BusinessType,
  is_manually_closed: boolean,
  manually_closed_at: string | null,
  availability: RestaurantAvailability,
  allowed_order_types: OrderType[],
  delivery_paused?: boolean,
  plan_features: PlanFeatures,
  subscription: RestaurantSubscription,
}

type UserData = {
  user: User,
  slug: string | null,
  restaurant: CurrentRestaurant | null,
  plan_usage: PlanUsage | null,
}

export async function getCurrentUser(): Promise<UserData | null> {
  try {
      return await serverFetch<UserData>("/user") ;
  } catch (error) {
    return null ; 
  }
}