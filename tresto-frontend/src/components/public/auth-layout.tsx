import type { ReactNode } from "react";
import Link from "next/link";
import { BellRing } from "lucide-react";
import BrandMark from "@/components/brand/brand-mark";
import DishArt from "@/components/brand/dish-art";
import { PLATFORM_NAME } from "@/lib/brand";

/**
 * Sign-in and restaurant setup frame: the form on ivory on the right (450 wide), a red illustrated
 * panel on the left. On narrow screens the form comes first and the illustration is hidden.
 */
export default function AuthLayout({
    title,
    description,
    stage,
    children,
}: {
    title: string;
    description?: string;
    /** Text indicator for multi-step flows, e.g. "الخطوة ١ من ٢". */
    stage?: string;
    children: ReactNode;
}) {
    return (
        <div dir="rtl" className="grid min-h-screen bg-ui-cream text-ui-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,610px)]">
            <main className="flex justify-center px-5 py-10 sm:px-10 lg:py-16">
                <div className="w-full max-w-[450px]">
                    <Link href="/" aria-label={`${PLATFORM_NAME} — الرئيسية`} className="inline-flex">
                        <BrandMark />
                    </Link>
                    {stage && <p className="mt-10 text-sm font-semibold text-ui-accent">{stage}</p>}
                    <h1 className={`${stage ? "mt-2" : "mt-12"} text-3xl font-semibold leading-tight sm:text-[40px]`}>{title}</h1>
                    {description && <p className="mt-3 text-[17px] text-ui-muted">{description}</p>}
                    <div className="mt-9">{children}</div>
                </div>
            </main>

            <aside aria-hidden="true" className="hidden flex-col bg-ui-accent px-[53px] py-14 text-ui-cream lg:flex">
                <BrandMark tone="ivory" />
                <p className="mt-14 text-[42px] font-semibold leading-[1.3]">
                    منيو رقمي وطلبات
                    <br />
                    من مكان واحد
                </p>
                <div className="relative mt-10 pb-24">
                    <div className="aspect-[504/346] w-full overflow-hidden rounded-3xl">
                        <DishArt />
                    </div>
                    <div className="absolute inset-x-[28px] bottom-0 rounded-[18px] bg-white p-5 text-ui-ink">
                        <div className="flex items-center justify-between">
                            <span className="text-[17px] font-semibold">طلب <bdi dir="ltr">#1048</bdi></span>
                            <span className="inline-flex h-7 items-center gap-1.5 rounded-[14px] bg-ui-context-bg px-3 text-xs font-semibold text-ui-accent">
                                <BellRing className="size-3.5" strokeWidth={1.7} />
                                طلب جديد
                            </span>
                        </div>
                        <p className="mt-2 text-sm text-ui-muted">طاولة ٠٤ · الفرع الرئيسي</p>
                        <div className="mt-3 flex items-center justify-between border-t border-ui-line pt-3">
                            <span className="text-sm text-ui-muted">المجموع</span>
                            <span className="text-lg font-semibold text-ui-accent">١٩٬٠٠٠ د.ع</span>
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
}

/** Shared auth/form field styling (label 14/600 above a 50-high input with radius 10). */
export const authLabelClass = "mb-2 block text-sm font-semibold text-ui-ink";
export const authInputClass =
    "h-[50px] w-full rounded-[10px] border border-ui-line bg-white px-4 text-[15px] text-ui-ink outline-none transition placeholder:text-ui-muted focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15";
