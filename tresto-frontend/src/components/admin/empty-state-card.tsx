"use client";

import Link from "next/link";

/**
 * Shared state card (empty catalog, validation failure, price change): a white card with radius 24,
 * a centered 31 / 600 heading, a 17 / 400 explanation and a 390 × 46 primary action.
 */
export default function EmptyStateCard({
    title,
    description,
    actionLabel,
    onAction,
    href,
}: {
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
    href?: string;
}) {
    const actionClass =
        "mt-8 inline-flex h-[46px] w-full max-w-[390px] items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white hover:bg-[#9a1e14]";

    return (
        <div className="mx-auto flex w-full max-w-[650px] flex-col items-center rounded-3xl border border-ui-line bg-white px-6 py-14 text-center sm:min-h-[408px] sm:justify-center">
            <h2 className="text-2xl font-semibold sm:text-[31px]">{title}</h2>
            <p className="mt-4 max-w-[480px] text-[17px] leading-8 text-ui-muted">{description}</p>
            {actionLabel &&
                (href ? (
                    <Link href={href} className={actionClass}>
                        {actionLabel}
                    </Link>
                ) : (
                    <button type="button" onClick={onAction} className={actionClass}>
                        {actionLabel}
                    </button>
                ))}
        </div>
    );
}
