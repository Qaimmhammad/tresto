import type { ReactNode } from "react";
import Header from "@/app/components/header";
import PublicFooter from "./public-footer";

/** Ivory public page frame shared by the homepage and the informational pages. */
export default function PublicShell({ children }: { children: ReactNode }) {
    return (
        <div dir="rtl" className="flex min-h-screen flex-col bg-ui-cream text-ui-ink">
            <Header />
            <main className="flex-1">{children}</main>
            <PublicFooter />
        </div>
    );
}

/**
 * Informational page frame: main text column on the right, a vertical red panel on the left
 * (340 wide, radius 24) that stacks below the text on narrow screens.
 */
export function InfoPageLayout({
    eyebrow,
    title,
    intro,
    panel,
    children,
}: {
    eyebrow?: string;
    title: string;
    intro?: ReactNode;
    panel: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="mx-auto grid w-full max-w-[1320px] gap-10 px-5 pb-20 pt-8 md:px-[60px] lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 min-[1440px]:px-0">
            <div className="min-w-0">
                {eyebrow && (
                    <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-active-bg px-3 text-xs font-semibold text-ui-accent">
                        {eyebrow}
                    </span>
                )}
                <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-[48px]">{title}</h1>
                {intro && <div className="mt-5 max-w-3xl text-lg leading-8 text-ui-muted">{intro}</div>}
                <div className="mt-10">{children}</div>
            </div>
            <aside className="h-fit rounded-3xl bg-ui-accent p-8 text-ui-cream lg:sticky lg:top-[125px]">{panel}</aside>
        </div>
    );
}
