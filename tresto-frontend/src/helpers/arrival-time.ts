/** "خلال 15 دقيقة", or "خلال ساعة" for 60, for a pickup customer's expected arrival. */
export function formatArrivalTime(minutes: number): string {
    return minutes === 60 ? "خلال ساعة" : `خلال ${minutes} دقيقة`;
}
