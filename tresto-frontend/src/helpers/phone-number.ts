/** Iraqi mobile number in local format, e.g. 07701234567 (mirrors the backend rule). */
const IRAQI_MOBILE_PATTERN = /^07[3-9]\d{8}$/;

/**
 * Normalizes an Iraqi mobile number to the local 07XXXXXXXXX format:
 * strips spaces, dashes, dots and parentheses, and converts +964 / 00964 / 964 prefixes to 0.
 */
export function normalizeIraqiPhoneNumber(phoneNumber: string): string {
    return phoneNumber
        .replace(/[\s\-().]/g, "")
        .replace(/^(?:\+|00)?964(?=7)/, "0");
}

export function isValidIraqiPhoneNumber(phoneNumber: string): boolean {
    return IRAQI_MOBILE_PATTERN.test(normalizeIraqiPhoneNumber(phoneNumber));
}
