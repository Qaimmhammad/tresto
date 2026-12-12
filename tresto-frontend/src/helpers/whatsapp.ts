import { PLATFORM_NAME } from "@/lib/brand";

/**
 * The platform's WhatsApp contact number (07738552533 in international format), defined once for
 * the contact page, the pricing page, the subscription banner and the upgrade dialogs.
 */
export const WHATSAPP_NUMBER = "9647738552533";

export function buildWhatsAppLink(message: string): string {
    return `https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function buildSubscriptionWhatsAppLink(restaurantName?: string | null): string {
    return buildWhatsAppLink(
        restaurantName
            ? `مرحباً، أرغب بالاشتراك في ${PLATFORM_NAME} لمطعم «${restaurantName}».`
            : `مرحباً، أرغب بالاشتراك في ${PLATFORM_NAME}.`
    );
}

/** Opens WhatsApp with a message naming the exact plan (and its monthly price) the visitor picked. */
export function buildPlanWhatsAppLink(planName: string, monthlyPrice: string): string {
    return buildWhatsAppLink(
        `مرحباً، أرغب بالاشتراك في باقة «${planName}» من ${PLATFORM_NAME} بسعر ${monthlyPrice} د.ع شهرياً. أرجو تزويدي بخطوات الاشتراك والدفع.`
    );
}

/** Opens WhatsApp for companies and large restaurant chains asking for a custom offer. */
export function buildEnterpriseWhatsAppLink(): string {
    return buildWhatsAppLink(
        `مرحباً، أدير شركة أو سلسلة مطاعم وأرغب بالحصول على عرض مخصص من ${PLATFORM_NAME} يناسب عدد فروعنا واحتياجاتنا.`
    );
}

/** Opens WhatsApp asking to renew (or change) the restaurant's current plan. */
export function buildRenewalWhatsAppLink(restaurantName: string, planLabel: string): string {
    return buildWhatsAppLink(
        `مرحباً، أرغب بتجديد اشتراك مطعم «${restaurantName}» في ${PLATFORM_NAME} (الباقة الحالية: ${planLabel}).`
    );
}
