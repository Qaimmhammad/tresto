/**
 * Tresto's WhatsApp contact number, defined once for the contact page, the subscription
 * banner and the upgrade dialogs.
 */
export const WHATSAPP_NUMBER = "9647878418574";

export function buildWhatsAppLink(message: string): string {
    return `https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function buildSubscriptionWhatsAppLink(restaurantName?: string | null): string {
    return buildWhatsAppLink(
        restaurantName
            ? `مرحباً، أرغب بالاشتراك في Tresto لمطعم «${restaurantName}».`
            : "مرحباً، أرغب بالاشتراك في Tresto."
    );
}
