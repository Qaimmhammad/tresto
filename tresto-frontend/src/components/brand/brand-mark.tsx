import { PLATFORM_NAME, PLATFORM_SYMBOL_SRC } from "@/lib/brand";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
    /** "red" on light surfaces, "ivory" on red surfaces. */
    tone?: "red" | "ivory";
    /** "md" is the standard arrangement: 44 × 44 symbol and a 27 / 600 name. */
    size?: "sm" | "md";
    /** Hide the typeset name (symbol only). */
    symbolOnly?: boolean;
    className?: string;
};

/**
 * Platform symbol with the display name typeset beside it. In an RTL row the symbol sits to the
 * right of the name. The symbol is drawn through a CSS mask so it can take either tone.
 */
export default function BrandMark({ tone = "red", size = "md", symbolOnly = false, className }: BrandMarkProps) {
    const color = tone === "red" ? "var(--ui-accent)" : "var(--ui-cream)";
    const box = size === "md" ? "size-11" : "size-8";

    return (
        <span className={cn("inline-flex items-center gap-2.5", className)} style={{ color }}>
            <span
                aria-hidden="true"
                className={cn("shrink-0", box)}
                style={{
                    backgroundColor: color,
                    WebkitMask: `url(${PLATFORM_SYMBOL_SRC}) center / contain no-repeat`,
                    mask: `url(${PLATFORM_SYMBOL_SRC}) center / contain no-repeat`,
                }}
            />
            {symbolOnly ? (
                <span className="sr-only">{PLATFORM_NAME}</span>
            ) : (
                <span
                    dir="auto"
                    className={cn("font-semibold leading-none", size === "md" ? "text-[27px]" : "text-xl")}
                >
                    {PLATFORM_NAME}
                </span>
            )}
        </span>
    );
}
