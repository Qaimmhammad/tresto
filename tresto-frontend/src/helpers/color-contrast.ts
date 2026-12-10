/** White or near-black, whichever reads better on `hexColor` (same rule as the public menu). */
export function getContrastTextColor(hexColor: string): string {
    const normalized = hexColor.replace("#", "");

    if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) {
        return "#FFFFFF";
    }

    const [r, g, b] = [0, 1, 2]
        .map((index) => parseInt(normalized.slice(index * 2, index * 2 + 2), 16) / 255)
        .map((value) => (value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)));

    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05 ? "#FFFFFF" : "#111827";
}

export function isHexColor(value: string): boolean {
    return /^#[0-9A-Fa-f]{6}$/.test(value);
}
