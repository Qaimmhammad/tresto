import Link from "next/link";
import BrandMark from "@/components/brand/brand-mark";
import { PLATFORM_DESCRIPTOR, PLATFORM_NAME } from "@/lib/brand";
import { publicNavLinks } from "@/lib/public-nav";

/** Public footer: identity and descriptor on the right, links in the middle, copyright on the left. */
export default function PublicFooter() {
    return (
        <footer dir="rtl" className="border-t border-ui-line bg-ui-cream">
            <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-8 px-5 py-10 md:px-[60px] lg:flex-row lg:items-center lg:justify-between min-[1440px]:px-0">
                <div className="flex flex-col gap-2">
                    <BrandMark size="sm" />
                    <p className="text-sm text-ui-muted">{PLATFORM_DESCRIPTOR}</p>
                </div>
                <nav aria-label="روابط التذييل" className="flex flex-wrap gap-x-6 gap-y-3 text-[15px] text-ui-muted">
                    {publicNavLinks.map((link) => (
                        <Link key={link.href} href={link.href} className="hover:text-ui-accent">
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <p className="text-sm text-ui-muted">
                    © {new Date().getFullYear()} <bdi>{PLATFORM_NAME}</bdi>. جميع الحقوق محفوظة.
                </p>
            </div>
        </footer>
    );
}
