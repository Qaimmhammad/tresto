"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import BrandMark from "@/components/brand/brand-mark";
import { PLATFORM_NAME } from "@/lib/brand";
import { publicNavLinks } from "@/lib/public-nav";


/** Public site header: identity at the far right, navigation, then the primary action and sign-in on the left. */
export default function Header() {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isOpen]);

    return (
        <>
            <header dir="rtl" className="sticky top-0 z-50 w-full border-b border-ui-line bg-ui-cream">
                <div className="mx-auto flex h-[92px] w-full max-w-[1320px] items-center gap-8 px-5 md:px-[60px] min-[1440px]:px-0">
                    <Link href="/" aria-label={`${PLATFORM_NAME} — الرئيسية`} className="shrink-0">
                        <BrandMark />
                    </Link>

                    <nav aria-label="روابط الموقع" className="hidden flex-1 items-center gap-7 lg:flex">
                        {publicNavLinks.slice(0, 4).map((link) => {
                            const active = pathname === link.href;
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    aria-current={active ? "page" : undefined}
                                    className={`text-[15px] transition-colors hover:text-ui-accent ${active ? "font-semibold text-ui-ink" : "text-ui-muted"}`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="ms-auto flex items-center gap-5 lg:ms-0">
                        <Link href="/login" className="hidden text-[15px] font-semibold text-ui-ink hover:text-ui-accent sm:inline">
                            تسجيل الدخول
                        </Link>
                        <Link
                            href="/login"
                            className="hidden h-[46px] w-[138px] items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white transition-colors hover:bg-[#9a1e14] sm:inline-flex"
                        >
                            ابدأ الآن
                        </Link>
                        <button
                            type="button"
                            aria-label="فتح القائمة"
                            aria-expanded={isOpen}
                            aria-controls="public-nav-drawer"
                            className="flex size-[46px] items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink hover:cursor-pointer lg:hidden"
                            onClick={() => setIsOpen(true)}
                        >
                            <Menu className="size-6" strokeWidth={1.7} />
                        </button>
                    </div>
                </div>
            </header>

            {isOpen && (
                <div className="fixed inset-0 z-[60] bg-ui-scrim lg:hidden" onClick={() => setIsOpen(false)} aria-hidden="true" />
            )}
            <aside
                id="public-nav-drawer"
                dir="rtl"
                aria-hidden={!isOpen}
                className={`fixed right-0 top-0 z-[61] flex h-dvh w-72 flex-col border-l border-ui-line bg-white transition-transform lg:hidden ${isOpen ? "translate-x-0" : "translate-x-full"}`}
            >
                <div className="flex h-[92px] items-center justify-between border-b border-ui-line px-5">
                    <BrandMark size="sm" />
                    <button
                        type="button"
                        aria-label="إغلاق القائمة"
                        tabIndex={isOpen ? 0 : -1}
                        onClick={() => setIsOpen(false)}
                        className="flex size-10 items-center justify-center rounded-[10px] text-ui-ink hover:cursor-pointer hover:bg-ui-admin-bg"
                    >
                        <X className="size-6" strokeWidth={1.7} />
                    </button>
                </div>
                <nav className="flex flex-col gap-1 p-4 text-[15px]">
                    {publicNavLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() => setIsOpen(false)}
                            className="rounded-[10px] px-3 py-3 text-ui-ink hover:bg-ui-active-bg hover:text-ui-accent"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <div className="mt-auto grid gap-3 border-t border-ui-line p-4">
                    <Link
                        href="/login"
                        tabIndex={isOpen ? 0 : -1}
                        className="flex h-[46px] items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white"
                    >
                        ابدأ الآن
                    </Link>
                    <Link
                        href="/login"
                        tabIndex={isOpen ? 0 : -1}
                        className="flex h-[46px] items-center justify-center rounded-[10px] border border-ui-line bg-white text-[15px] font-semibold text-ui-ink"
                    >
                        تسجيل الدخول
                    </Link>
                </div>
            </aside>
        </>
    );
}
